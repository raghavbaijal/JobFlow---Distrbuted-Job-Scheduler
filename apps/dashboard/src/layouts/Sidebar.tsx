import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  FolderOpen,
  List,
  Zap,
  RefreshCcw,
  AlertTriangle,
  BarChart3,
  Activity,
  Settings,
  ChevronLeft,
  Cpu,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { useOrg } from '@/contexts/OrgContext';
import { useSocket } from '@/contexts/SocketContext';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

const NAV_ITEMS = [
  { label: 'Dashboard', icon: LayoutDashboard, to: '/' },
  { label: 'Organizations', icon: Building2, to: '/organizations' },
  { label: 'Projects', icon: FolderOpen, to: '/projects' },
  { label: 'Queues', icon: List, to: '/queues' },
  { label: 'Jobs', icon: Zap, to: '/jobs' },
  { label: 'Workers', icon: Cpu, to: '/workers' },
  { label: 'Retry Policies', icon: RefreshCcw, to: '/retry-policies' },
  { label: 'Dead Letter Queue', icon: AlertTriangle, to: '/dlq' },
  { label: 'Exec Logs', icon: Activity, to: '/logs' },
  { label: 'Analytics', icon: BarChart3, to: '/analytics' },
  { label: 'Settings', icon: Settings, to: '/settings' },
];

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const { user } = useAuth();
  const { currentOrg } = useOrg();
  const { connected } = useSocket();

  return (
    <aside
      className={cn(
        'flex h-screen flex-col bg-sidebar border-r border-sidebar-border transition-all duration-300',
        collapsed ? 'w-16' : 'w-64',
      )}
    >
      {/* Logo / Header */}
      <div className="flex h-16 items-center justify-between px-4 border-b border-sidebar-border">
        {!collapsed && (
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <Zap className="h-4 w-4 text-white" />
            </div>
            <div>
              <p className="text-sm font-bold text-sidebar-foreground">JobFlow</p>
              <p className="text-xs text-muted-foreground truncate max-w-[120px]">
                {currentOrg?.name ?? 'No org'}
              </p>
            </div>
          </div>
        )}
        {collapsed && (
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary mx-auto">
            <Zap className="h-4 w-4 text-white" />
          </div>
        )}
        {!collapsed && (
          <button
            onClick={onToggle}
            className="rounded-md p-1 hover:bg-sidebar-accent text-muted-foreground hover:text-sidebar-foreground transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-1">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors',
                isActive
                  ? 'bg-sidebar-primary/20 text-sidebar-primary font-medium'
                  : 'text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground',
                collapsed && 'justify-center px-2',
              )
            }
            title={collapsed ? item.label : undefined}
          >
            <item.icon className="h-4 w-4 flex-shrink-0" />
            {!collapsed && <span>{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Footer: user + socket status */}
      <div className="border-t border-sidebar-border p-4">
        {!collapsed && (
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/20 text-primary text-xs font-bold">
              {user?.firstName?.[0] ?? user?.email?.[0]?.toUpperCase() ?? 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium truncate">
                {user?.firstName
                  ? `${user.firstName} ${user.lastName ?? ''}`.trim()
                  : user?.email}
              </p>
              <div className="flex items-center gap-1 mt-0.5">
                <div
                  className={cn(
                    'h-1.5 w-1.5 rounded-full',
                    connected ? 'bg-emerald-400' : 'bg-red-400',
                  )}
                />
                <span className="text-xs text-muted-foreground">
                  {connected ? 'Connected' : 'Offline'}
                </span>
              </div>
            </div>
          </div>
        )}
        {collapsed && (
          <div className="flex justify-center">
            <div
              className={cn(
                'h-2 w-2 rounded-full',
                connected ? 'bg-emerald-400' : 'bg-red-400',
              )}
            />
          </div>
        )}
      </div>
    </aside>
  );
}
