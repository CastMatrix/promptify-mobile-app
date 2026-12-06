import { fireEvent, render, screen } from '@testing-library/react-native';

import { AppButton } from '../../design-system/components/AppButton';
import { ThemeProvider } from '../../design-system/themes/ThemeContext';
import { lightTheme } from '../../design-system/themes';

describe('AppButton', () => {
  it('calls onPress once when enabled', () => {
    const onPress = jest.fn();
    render(
      <ThemeProvider theme={lightTheme}>
        <AppButton label="Save" onPress={onPress} />
      </ThemeProvider>,
    );
    fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not call onPress while loading', () => {
    const onPress = jest.fn();
    render(
      <ThemeProvider theme={lightTheme}>
        <AppButton label="Save" loading onPress={onPress} />
      </ThemeProvider>,
    );
    fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(onPress).not.toHaveBeenCalled();
  });
});
