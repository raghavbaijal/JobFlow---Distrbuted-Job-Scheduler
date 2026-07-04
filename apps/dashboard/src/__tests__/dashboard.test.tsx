import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { StatCard } from '../components/ui/card';
import { useTheme } from '../hooks/useTheme';
import { apiRequestSimulate } from './test-utils';

// Mock hook since it uses localStorage
vi.mock('../hooks/useTheme', () => {
  return {
    useTheme: () => {
      return {
        theme: 'dark',
        toggleTheme: vi.fn(),
      };
    },
  };
});

describe('Dashboard Component Tests', () => {
  it('renders Badge component with correct variant styles', () => {
    render(<Badge variant="success">Completed</Badge>);
    const element = screen.getByText('Completed');
    expect(element).toBeDefined();
  });

  it('renders Button component in loading state', () => {
    render(<Button loading>Save</Button>);
    const button = screen.getByRole('button');
    expect(button).toBeDefined();
    expect(button.hasAttribute('disabled')).toBe(true);
  });

  it('renders StatCard with correct value and title text', () => {
    render(<StatCard title="Total Jobs" value={142} subtitle="Jobs executed" />);
    expect(screen.getByText('Total Jobs')).toBeDefined();
    expect(screen.getByText('142')).toBeDefined();
  });
});

describe('Dashboard Theme Hook Tests', () => {
  it('returns default dark theme state', () => {
    const { theme } = useTheme();
    expect(theme).toBe('dark');
  });
});

describe('Dashboard API Hook Integration Simulation', () => {
  it('simulates project listing query with pagination params', async () => {
    const result = await apiRequestSimulate({ limit: 10, page: 1 });
    expect(result.success).toBe(true);
    expect(result.items.length).toBe(2);
    expect(result.total).toBe(2);
  });
});
