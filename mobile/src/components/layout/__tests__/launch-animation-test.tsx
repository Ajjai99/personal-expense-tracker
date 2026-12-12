import { act, render, screen } from "@testing-library/react-native";

import LaunchAnimation from "../launch-animation";

jest.mock("@/utils/haptics", () => ({ tapFeedback: jest.fn() }));

const { tapFeedback } = jest.requireMock<{ tapFeedback: jest.Mock }>("@/utils/haptics");

describe("LaunchAnimation", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    tapFeedback.mockClear();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it("taps when the wallet shuts and finishes once the app is ready", async () => {
    const onFinish = jest.fn();
    const view = await render(<LaunchAnimation ready onShown={jest.fn()} onFinish={onFinish} />);

    expect(screen.getByLabelText("Personal Expense Tracker is opening")).toBeTruthy();
    expect(onFinish).not.toHaveBeenCalled();

    await act(() => jest.advanceTimersByTime(2000));
    expect(tapFeedback).toHaveBeenCalledTimes(1);
    expect(onFinish).not.toHaveBeenCalled();

    // The name stays on screen until ~2.64 s; the 0.36 s fade-out follows.
    await act(() => jest.advanceTimersByTime(600));
    expect(onFinish).not.toHaveBeenCalled();
    await act(() => jest.advanceTimersByTime(100));
    await act(() => jest.advanceTimersByTime(1000));
    expect(onFinish).toHaveBeenCalledTimes(1);
    view.unmount();
  });

  it("waits with the wallet shut until the session is restored", async () => {
    const onFinish = jest.fn();
    const props = { onShown: jest.fn(), onFinish };
    const view = await render(<LaunchAnimation ready={false} {...props} />);

    await act(() => jest.advanceTimersByTime(5000));
    expect(onFinish).not.toHaveBeenCalled();

    await view.rerender(<LaunchAnimation ready {...props} />);
    await act(() => jest.advanceTimersByTime(1000));
    expect(onFinish).toHaveBeenCalledTimes(1);
    view.unmount();
  });
});
