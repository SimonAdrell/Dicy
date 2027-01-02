#!/usr/bin/env python3
"""Uploads a signed bundle to Google Play's internal test: play-upload.py <Dicy.aab>

PLAY_ACCESS_TOKEN is a short-lived Google token. PLAY_RELEASE_STATUS is `draft`
(also when empty) or `completed`. The app and the track are fixed on purpose:
no input can make this publish to production.
"""
import json
import os
import sys
import urllib.error
import urllib.request

API = 'https://androidpublisher.googleapis.com'
APP = 'androidpublisher/v3/applications/se.codebysimon.dicy/edits'
TRACK = 'internal'


class Failed(Exception):
    pass


def call(step, method, path, token, body=None, content_type='application/json', size=None):
    headers = {'Authorization': f'Bearer {token}', 'Content-Type': content_type}
    if size is not None:
        headers['Content-Length'] = str(size)
    request = urllib.request.Request(f'{API}/{path}', data=body, method=method, headers=headers)
    try:
        with urllib.request.urlopen(request, timeout=600) as response:
            return json.load(response)
    except urllib.error.HTTPError as error:
        text = error.read().decode('utf-8', 'replace')
        try:
            text = json.loads(text)['error']['message']
        except (ValueError, KeyError, TypeError):
            text = text[:500]
        message = f'{step} failed, HTTP {error.code}: {text}'
        if 'draft app' in text.lower():
            message += (' -- Google has not reviewed the app yet, so only drafts are allowed.'
                        ' Remove the variable PLAY_RELEASE_STATUS or set it to draft.')
        raise Failed(message) from None
    except (OSError, ValueError) as error:
        raise Failed(f'{step} failed: {error}') from None


def upload(bundle, token, status):
    status = status or 'draft'
    if status not in ('draft', 'completed'):
        raise Failed(f'PLAY_RELEASE_STATUS must be draft or completed, not "{status}"')
    if not token:
        raise Failed('PLAY_ACCESS_TOKEN is missing')

    # Nothing changes on Google Play until the last call, the commit.
    edit = call('Starting the edit', 'POST', APP, token, b'{}')['id']
    with open(bundle, 'rb') as file:
        version = call('Uploading the bundle', 'POST', f'upload/{APP}/{edit}/bundles?uploadType=media',
                       token, file, 'application/octet-stream', os.path.getsize(bundle))['versionCode']
    release = {'track': TRACK, 'releases': [{'status': status, 'versionCodes': [str(version)]}]}
    call('Choosing the track', 'PUT', f'{APP}/{edit}/tracks/{TRACK}', token, json.dumps(release).encode())
    call('Committing the edit', 'POST', f'{APP}/{edit}:commit', token, b'')
    return version, status


def summary(text):
    path = os.environ.get('GITHUB_STEP_SUMMARY')
    if path:
        with open(path, 'a', encoding='utf-8') as file:
            file.write(f'### Google Play\n\n{text}\n')


def main():
    try:
        version, status = upload(sys.argv[1], os.environ.get('PLAY_ACCESS_TOKEN'),
                                 os.environ.get('PLAY_RELEASE_STATUS'))
    except Failed as error:
        # One line, so that no part of the message is read as a workflow command.
        text = ' '.join(str(error).split())
        print(f'::error::{text}')
        summary(f'**Not uploaded.** {text}')
        return 1
    text = f'Uploaded version code {version} to the {TRACK} track with status `{status}`.'
    if status == 'draft':
        text += ' Testers get it when you roll out the draft in Play Console.'
    print(text)
    summary(text)
    return 0


if __name__ == '__main__':
    sys.exit(main())
