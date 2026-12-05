import {
  fireEvent,
  render,
  screen,
  userEvent,
  waitFor,
} from '@testing-library/react-native';
import {AddUserModal} from '../addPlayerModal';
jest.mock('@helpers/Image/ImageTaker');

jest.mock('react-i18next', () => ({
  // this mock makes sure any components using the translate hook can use it without a warning being shown
  useTranslation: () => {
    return {
      t: (str: string): string => str,
      i18n: {
        changeLanguage: () => new Promise(() => {}),
      },
    };
  },
  initReactI18next: {
    type: '3rdParty',
    init: () => {},
  },
}));

const hosts = (type: string) =>
  screen.root?.queryAll(element => element.type === type) ?? [];

async function setup<T>(jsx: React.ReactElement<T>) {
  return {
    user: userEvent.setup(),
    ...(await render(jsx)),
  };
}

test('Triggers function when pressing button', async () => {
  //   const user = userEvent.setup();
  const visible = true;
  const onBackdropPress = () => {};
  const mockFn = jest.fn();

  const {user} = await setup(
    <AddUserModal
      visible={visible}
      onSubmit={mockFn}
      onBackdropPress={onBackdropPress}
    />,
  );

  await user.type(screen.getByTestId('App.username'), 'Player name');
  await user.press(screen.getByText('player.addNewPlayerSaveButton'));

  expect(mockFn).toHaveBeenCalled();
  expect(mockFn).toHaveBeenCalledWith('Player name', '');
});

test('Trims the player name', async () => {
  const onSubmit = jest.fn();
  const {user} = await setup(
    <AddUserModal visible onSubmit={onSubmit} onBackdropPress={() => {}} />,
  );

  await user.type(screen.getByTestId('App.username'), '  Player name ');
  await user.press(screen.getByText('player.addNewPlayerSaveButton'));

  expect(onSubmit).toHaveBeenCalledWith('Player name', '');
});

test('Closes on the Android back button', async () => {
  const onBackdropPress = jest.fn();
  await render(
    <AddUserModal
      visible
      onSubmit={() => {}}
      onBackdropPress={onBackdropPress}
    />,
  );

  await fireEvent(hosts('Modal')[0], 'requestClose');

  expect(onBackdropPress).toHaveBeenCalledTimes(1);
});

test('Shows the picture that will be saved when the modal is reopened', async () => {
  const onSubmit = jest.fn();
  const modal = (visible: boolean) => (
    <AddUserModal
      visible={visible}
      onSubmit={onSubmit}
      onBackdropPress={() => {}}
    />
  );
  const {user, rerender} = await setup(modal(true));
  const pictures = () =>
    hosts('Image').map(image => (image.props.source as {uri?: string})?.uri);

  // The mocked camera returns a picture at the path "test".
  await user.press(screen.getByTestId('avatarCreation'));
  expect(pictures()).toEqual(['test']);

  // Hiding unmounts the modal content, and with it the avatar's own state.
  await rerender(modal(false));
  await waitFor(() => expect(screen.queryByTestId('App.username')).toBeNull());
  await rerender(modal(true));
  await screen.findByTestId('App.username');

  expect(pictures()).toEqual(['test']);
  await user.type(screen.getByTestId('App.username'), 'Player name');
  await user.press(screen.getByText('player.addNewPlayerSaveButton'));
  expect(onSubmit).toHaveBeenCalledWith('Player name', 'test');
});

test('Asks for a name instead of saving a nameless player', async () => {
  const onSubmit = jest.fn();
  const {user} = await setup(
    <AddUserModal visible onSubmit={onSubmit} onBackdropPress={() => {}} />,
  );

  await user.type(screen.getByTestId('App.username'), '   ');
  await user.press(screen.getByText('player.addNewPlayerSaveButton'));

  expect(onSubmit).not.toHaveBeenCalled();
  expect(screen.getByText('player.nameRequired')).toBeTruthy();

  await user.type(screen.getByTestId('App.username'), 'Alice');
  expect(screen.queryByText('player.nameRequired')).toBeNull();
  await user.press(screen.getByText('player.addNewPlayerSaveButton'));
  expect(onSubmit).toHaveBeenCalledWith('Alice', '');
});
