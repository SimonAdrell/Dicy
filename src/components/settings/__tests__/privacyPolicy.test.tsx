import {
  act,
  fireEvent,
  render,
  screen,
  userEvent,
} from '@testing-library/react-native';
import i18n from '../../../../i18n';
import enPolicy from '../../../../language/json/en/privacyPolicy.json';
import svPolicy from '../../../../language/json/sv/privacyPolicy.json';
import {PRIVACY_CONTACT_EMAIL} from '../privacyPolicy';
import {SettingsModal} from '../settingsModal';

// The language of the device; its native module does not exist under Jest.
jest.mock('@os-team/i18next-react-native-language-detector', () => ({
  __esModule: true,
  default: {type: 'languageDetector', detect: () => 'en'},
}));

type Section = {
  heading: string;
  paragraphs?: string[];
  items?: {label?: string; text: string}[];
  closing?: string[];
};
type Policy = Omit<typeof enPolicy, 'sections'> & {sections: Section[]};

const LANGUAGES = [
  {
    code: 'en',
    policy: enPolicy as Policy,
    open: 'Privacy policy',
    close: 'Close',
    contact: `Questions: ${PRIVACY_CONTACT_EMAIL}`,
  },
  {
    code: 'sv',
    policy: svPolicy as Policy,
    open: 'Integritetspolicy',
    close: 'Stäng',
    contact: `Frågor: ${PRIVACY_CONTACT_EMAIL}`,
  },
];

const everyText = ({title, effective, summary, sections}: Policy) => [
  title,
  effective,
  `${summary.label} ${summary.text}`,
  ...sections.flatMap(({heading, paragraphs, items, closing}) => [
    heading,
    ...(paragraphs ?? []),
    ...(items ?? []).map(({label, text}) =>
      label ? `• ${label} ${text}` : `• ${text}`,
    ),
    ...(closing ?? []),
  ]),
];

const openPolicy = async (code: string, label: string) => {
  await act(async () => {
    await i18n.changeLanguage(code);
  });
  const onExit = jest.fn();
  const user = userEvent.setup();
  await render(<SettingsModal visible onExit={onExit} />);
  await user.press(screen.getByRole('button', {name: label}));
  return {onExit, user};
};

const expectSettingsShown = () => {
  expect(screen.queryByTestId('privacyPolicy')).toBeNull();
  expect(screen.getByTestId('openPrivacyPolicy')).toBeTruthy();
};

describe.each(LANGUAGES)(
  'Privacy policy in $code',
  ({code, policy, open, close, contact}) => {
    it('shows the whole text from the settings', async () => {
      await openPolicy(code, open);

      for (const text of everyText(policy)) {
        expect(screen.getByText(text)).toBeTruthy();
      }
      expect(screen.getByText(contact).props.selectable).toBe(true);
    });

    it('goes back to the settings with the close button', async () => {
      const {onExit, user} = await openPolicy(code, open);

      await user.press(screen.getByRole('button', {name: close}));

      expectSettingsShown();
      expect(onExit).not.toHaveBeenCalled();
    });
  },
);

it('closes only the policy on the first Android back press', async () => {
  const {onExit} = await openPolicy('en', 'Privacy policy');
  const pressBack = () =>
    fireEvent(
      screen.container.queryAll(node => node.type === 'Modal')[0],
      'requestClose',
    );

  await pressBack();
  expectSettingsShown();
  expect(onExit).not.toHaveBeenCalled();

  await pressBack();
  expect(onExit).toHaveBeenCalledTimes(1);
});

it('has the same sections in both languages', () => {
  const shape = (policy: Policy) =>
    policy.sections.map(({paragraphs, items, closing}) => ({
      paragraphs: paragraphs?.length,
      items: items?.map(({label}) => label !== undefined),
      closing: closing?.length,
    }));

  expect(shape(svPolicy)).toEqual(shape(enPolicy));
  expect(Object.keys(svPolicy)).toEqual(Object.keys(enPolicy));
});
