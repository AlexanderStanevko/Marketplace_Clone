// @vitest-environment jsdom
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError, endpoints, getJSON, publicErrorCodes } from '@/shared/api';

import { healthQuery } from '../model/health-query';
import { HealthPage } from './HealthPage';

vi.mock(import('@/shared/api'), async (importOriginal) => ({
  ...(await importOriginal()),
  getJSON: vi.fn(),
}));

const request = vi.mocked(getJSON);
let client: QueryClient;

function AdditionalObserver() {
  useQuery(healthQuery);
  return null;
}

beforeEach(() => {
  client = new QueryClient();
  request.mockReset();
});

afterEach(() => {
  cleanup();
  client.clear();
});

describe('HealthPage', () => {
  it('announces loading and shares the current health request with another observer', async () => {
    request.mockResolvedValue({ status: 'ok' });

    render(
      <QueryClientProvider client={client}>
        <HealthPage />
        <AdditionalObserver />
      </QueryClientProvider>,
    );

    expect(screen.getByRole('heading').textContent).toBe('Marketplace health check');
    expect(screen.getByRole('status').textContent).toBe('Checking the backend…');
    const status = await screen.findByText('The backend is reachable.');
    expect(screen.getByRole('status')).toBe(status);
    expect(request).toHaveBeenCalledExactlyOnceWith(endpoints.health, expect.any(AbortSignal));
  });

  it('announces a localized error and recovers after an explicit retry', async () => {
    request
      .mockRejectedValueOnce(new ApiError(publicErrorCodes.internal))
      .mockResolvedValueOnce({ status: 'ok' });
    render(
      <QueryClientProvider client={client}>
        <HealthPage />
      </QueryClientProvider>,
    );

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe('The backend encountered an error.');
    expect(request).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

    await screen.findByText('The backend is reachable.');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('treats a malformed success response as an error', async () => {
    request.mockResolvedValue({ status: 'unknown' });

    render(
      <QueryClientProvider client={client}>
        <HealthPage />
      </QueryClientProvider>,
    );

    expect((await screen.findByRole('alert')).textContent).toBe(
      'The health check could not be completed. Try again.',
    );
    expect(screen.queryByText('The backend is reachable.')).toBeNull();
  });

  it('cancels the request when its last observer unmounts', () => {
    request.mockReturnValue(new Promise(() => {}));
    const view = render(
      <QueryClientProvider client={client}>
        <HealthPage />
      </QueryClientProvider>,
    );
    const signal = request.mock.calls[0]?.[1];

    view.unmount();

    expect(signal?.aborted).toBe(true);
  });
});
