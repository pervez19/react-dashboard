import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Switch } from '../../shared/components/Switch/Switch';

describe('Switch', () => {
  it('reports the new value, also when the label is clicked', async () => {
    const onChange = jest.fn();
    render(<Switch label="Email alerts" checked={false} onChange={onChange} />);
    await userEvent.click(screen.getByRole('switch', { name: 'Email alerts' }));
    await userEvent.click(screen.getByText('Email alerts'));
    expect(onChange.mock.calls).toEqual([[true], [true]]);
  });

  it('can be disabled and can have its own screen reader name', () => {
    render(<Switch label="Active" ariaLabel="Active status of Bob" checked disabled />);
    const control = screen.getByRole('switch', { name: 'Active status of Bob' });
    expect(control).toBeChecked();
    expect(control).toBeDisabled();
  });
});
