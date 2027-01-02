#!/usr/bin/env python3
"""Uploads signed/Dicy.aab to Google Play's internal test.

PLAY_ACCESS_TOKEN is a short-lived Google token. PLAY_RELEASE_STATUS is `draft`
(also when empty) or `completed`. The app and the track are fixed on purpose:
no input can make this publish to production.
"""
import http.client
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request

API = 'https://androidpublisher.googleapis.com'
APP = 'androidpublisher/v3/applications/se.codebysimon.dicy/edits'
TRACK = 'internal'
BUNDLE = 'signed/Dicy.aab'


class Failed(Exception):
    """The upload stopped. Google Play is unchanged, except maybe for Unknown."""


class DraftApp(Failed):
    """Google allows only draft releases until it has reviewed the app."""


class Unknown(Failed):
    """The commit was sent but its reply was lost."""


def call(step, method, path, token, body=None, content_type='application/json', size=None):
    headers = {'Authorization': f'Bearer {token}', 'Content-Type': content_type}
    if size is not None:
        headers['Content-Length'] = str(size)
    request = urllib.request.Request(f'{API}/{path}', data=body, method=method, headers=headers)
    try:
        with urllib.request.urlopen(request, timeout=600) as response:
            reply = json.load(response)
        if not isinstance(reply, dict):
            raise ValueError('unexpected reply')
        return reply
    except urllib.error.HTTPError as error:
        raise refusal(step, error) from None
    except (OSError, http.client.HTTPException, ValueError) as error:
        raise Failed(f'{step} failed: {error!r}') from error


def refusal(step, error):
    try:
        text = error.read().decode('utf-8', 'replace')
    except (OSError, http.client.HTTPException):
        text = '(the error message was lost)'
    try:
        text = str(json.loads(text)['error']['message'])
    except (ValueError, KeyError, TypeError):
        text = text[:500]
    message = f'{step} failed, HTTP {error.code}: {text}'
    if 'draft app' in text.lower():
        failed = DraftApp(message + ' -- Google has not reviewed the app yet, so only drafts are allowed.'
                          ' Remove the variable PLAY_RELEASE_STATUS or set it to draft.')
    else:
        failed = Failed(message)
    failed.code = error.code
    return failed


def field(step, reply, key):
    if not reply.get(key):
        raise Failed(f'{step} failed: "{key}" is missing in the reply')
    return reply[key]


def releases_to_keep(path, token):
    """What is on the track now, without old drafts."""
    try:
        track = call('Reading the track', 'GET', path, token)
    except Failed as error:
        if getattr(error, 'code', None) == 404:
            return []
        raise
    return [release for release in track.get('releases') or [] if release.get('status') != 'draft']


def publish(edit_path, releases, token):
    body = json.dumps({'track': TRACK, 'releases': releases}).encode()
    call('Choosing the track', 'PUT', f'{edit_path}/tracks/{TRACK}', token, body)
    step = 'Committing the edit'
    try:
        call(step, 'POST', f'{edit_path}:commit', token, b'')
    except Failed as error:
        if hasattr(error, 'code'):
            raise
        raise Unknown(f'{error} -- The reply was lost, so the version may be on Google Play or not.'
                      ' Check Play Console before you run this again.') from None


def upload(token, status):
    """Returns the version code, the status and whether a live release was left out."""
    status = status or 'draft'
    if status not in ('draft', 'completed'):
        raise Failed(f'PLAY_RELEASE_STATUS must be draft or completed, not "{status}"')
    # Checked here because Python's own error would show the token.
    if not token or not (token.isascii() and token.isprintable()):
        raise Failed('PLAY_ACCESS_TOKEN is missing or broken')

    # Nothing changes on Google Play until the last call, the commit.
    step = 'Starting the edit'
    edit = field(step, call(step, 'POST', APP, token, b'{}'), 'id')
    edit_path = f"{APP}/{urllib.parse.quote(str(edit), safe='')}"
    step = 'Uploading the bundle'
    with open(BUNDLE, 'rb') as file:
        reply = call(step, 'POST', f'upload/{edit_path}/bundles?uploadType=media', token, file,
                     'application/octet-stream', os.path.getsize(BUNDLE))
    version = field(step, reply, 'versionCode')

    new = {'status': status, 'versionCodes': [str(version)]}
    # The list replaces what is on the track. A draft reaches nobody, so send
    # the release that testers have along with it.
    keep = releases_to_keep(f'{edit_path}/tracks/{TRACK}', token) if status == 'draft' else []
    try:
        publish(edit_path, keep + [new], token)
    except DraftApp:
        if not keep:
            raise
        # Before its review of the app, Google can refuse the live release too.
        publish(edit_path, [new], token)
        return version, status, True
    return version, status, False


def summary(text):
    path = os.environ.get('GITHUB_STEP_SUMMARY')
    if path:
        with open(path, 'a', encoding='utf-8') as file:
            file.write(f'### Google Play\n\n{text}\n')


def main():
    try:
        version, status, left_out = upload(os.environ.get('PLAY_ACCESS_TOKEN'), os.environ.get('PLAY_RELEASE_STATUS'))
    except Failed as error:
        # One line, so that no part of the message is read as a workflow command.
        text = ' '.join(str(error).split())
        print(f'::error::{text}')
        result = 'Outcome unknown.' if isinstance(error, Unknown) else 'Not uploaded.'
        summary(f'**{result}** {text}')
        return 1
    text = f'Uploaded version code {version} to the {TRACK} track with status `{status}`.'
    if status == 'draft':
        text += ' Testers get it when you roll out the draft in Play Console.'
    if left_out:
        text += (' NOTE: Google refused to keep the live release in the list, so it was not resent.'
                 ' Check in Play Console that testers still have a version.')
    print(text)
    summary(text)
    return 0


if __name__ == '__main__':
    sys.exit(main())
