'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useAuth } from '@/src/hooks/useAuth';
import { useEffect, useState } from 'react';
import { ChevronDown, GraduationCap } from 'lucide-react';
import { useSchoolDetail } from '@/src/hooks/queries/useSchools';

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  badge?: string;
  children?: NavItem[];
}

const adminNavItems: NavItem[] = [
  {
    label: 'Dashboard',
    href: '/dashboard/admin',
    icon: '📊',
  },
  {
    label: 'Members',
    href: '#',
    icon: '👥',
    children: [
      { label: 'All Members', href: '/dashboard/admin/members', icon: '👤' },
      { label: 'Students', href: '/dashboard/admin/members?type=STUDENT', icon: '🎓' },
      { label: 'Teachers', href: '/dashboard/admin/members?type=TEACHER', icon: '👨‍🏫' },
      { label: 'Parents', href: '/dashboard/admin/members?type=PARENT', icon: '👨‍👩‍👧' },
      { label: 'Bursar', href: '/dashboard/admin/members?type=BURSAR', icon: '💼' },
    ],
  },
  {
    label: 'Academics',
    href: '#',
    icon: '📚',
    children: [
      { label: 'Classes', href: '/dashboard/admin/classes', icon: '🏫' },
      { label: 'Subjects', href: '/dashboard/admin/subjects', icon: '📖' },
      { label: 'Sessions', href: '/dashboard/admin/sessions', icon: '📅' },
      { label: 'Promote students', href: '/dashboard/admin/enrollments', icon: '⬆️' },
    ],
  },
  {
    label: 'Timetable',
    href: '/dashboard/admin/timetable',
    icon: '⏰',
  },
  {
    label: 'Announcements',
    href: '/dashboard/admin/announcements',
    icon: '📣',
  },
  {
    label: 'Reports',
    href: '#',
    icon: '📈',
    children: [
      { label: 'Academic Reports', href: '/dashboard/admin/reports/academic', icon: '📋' },
      { label: 'Financial Reports', href: '/dashboard/admin/reports/financial', icon: '💰' },
      { label: 'Attendance', href: '/dashboard/admin/reports/attendance', icon: '✓' },
    ],
  },
  {
    label: 'Settings',
    href: '/dashboard/admin/settings',
    icon: '⚙️',
  },
];

export function Sidebar({
  mobileOpen,
  onMobileClose,
}: {
  mobileOpen: boolean;
  onMobileClose: () => void;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams()
  const { user, school } = useAuth();
  const schoolName = school?.name || 'SchoolHub';
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const currentSearch = searchParams.toString();

  useEffect(() => {
    onMobileClose();
  }, [pathname, currentSearch, onMobileClose]);

  const toggleExpanded = (label: string) => {
    const newExpanded = new Set(expanded);
    if (newExpanded.has(label)) {
      newExpanded.delete(label);
    } else {
      newExpanded.add(label);
    }
    setExpanded(newExpanded);
  };

// Replace the current isActive with this
const isActive = (href: string) => {
  const [hrefPath, hrefQuery] = href.split('?');
  
  if (!hrefQuery) { //if no query is provide with the URL
    return pathname === hrefPath || pathname.startsWith(hrefPath + '/'); //matches URL with pure pathname 
  }

  // IF query string is provided —  pathname and the specific param are matched
  const hrefParams = new URLSearchParams(hrefQuery);
  const currentParams = new URLSearchParams(searchParams.toString());

  return (
    pathname === hrefPath &&
    [...hrefParams.entries()].every(
      ([key, val]) => currentParams.get(key) === val
    )
  );
};
  const NavLinks = ({ items }: { items: NavItem[] }) => (
    <nav className="space-y-1 px-2">
      {items.map((item) => {
        const hasChildren = item.children && item.children.length > 0;
        const active = hasChildren
          ? item.children!.some((child) => isActive(child.href))
          : isActive(item.href);
        const isExpanded = expanded.has(item.label);

        return (
          <div key={item.label}>
            {hasChildren ? (
              <button
                type="button"
                aria-expanded={isExpanded}
                onClick={() => toggleExpanded(item.label)}
                className={`w-full flex items-center justify-between px-4 py-2.5 rounded-lg transition-colors ${
                  active
                    ? 'bg-blue-100 text-blue-700 font-semibold'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <span className="flex items-center gap-3 flex-1 text-left">
                  <span className="text-lg">{item.icon}</span>
                  <span className="text-sm font-medium">{item.label}</span>
                  {item.badge && (
                    <span className="ml-auto bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                      {item.badge}
                    </span>
                  )}
                </span>
                <ChevronDown
                  size={18}
                  className={`transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                />
              </button>
            ) : (
              <Link
                href={item.href}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg transition-colors ${
                  active
                    ? 'bg-blue-100 text-blue-700 font-semibold'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <span className="text-lg">{item.icon}</span>
                <span className="text-sm font-medium">{item.label}</span>
                {item.badge && (
                  <span className="ml-auto bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                    {item.badge}
                  </span> 
                )}
              </Link>
            )}

            {hasChildren && isExpanded && (
              <div className="pl-8 space-y-1 mt-1 border-l-2 border-gray-200">
                {item.children?.map((child) => (
                  <Link
                    key={child.label}
                    href={child.href}
                    className={`block px-4 py-2 rounded-lg text-sm transition-colors ${
                      isActive(child.href)
                        ? 'bg-blue-50 text-blue-700 font-semibold'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <span className="inline-block mr-2">{child.icon}</span>
                    {child.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/20 z-40 md:hidden"
          onClick={onMobileClose}
        />
      )}

      {/* Sidebar */}
      <aside
        id="admin-mobile-navigation"
        aria-label="Admin navigation"
        className={`fixed md:sticky top-0 left-0 h-screen w-64 bg-white border-r border-gray-200 overflow-y-auto z-50 md:z-40 transition-transform ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Logo Section */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-linear-to-br from-blue-500 to-blue-700 rounded-lg flex items-center justify-center">
              <GraduationCap size={22} className="text-white" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-bold text-gray-900">{schoolName }</h1>
              <p className="text-xs text-gray-500">{user?.role ? user?.role.charAt(0).toUpperCase() + user?.role.slice(1).toLowerCase() : ''}</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <NavLinks items={adminNavItems} />

        {/* Help Section */}
        {/* <div className="absolute bottom-6 left-6 right-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <p className="text-sm font-medium text-gray-900 mb-2">Need Help?</p>
          <p className="text-xs text-gray-600 mb-3">
            Check our documentation or contact support
          </p>
          <button className="w-full px-3 py-2 bg-blue-600 text-white text-xs font-medium rounded hover:bg-blue-700 transition-colors">
            Get Support
          </button>
        </div> */}
      </aside>
    </>
  );
}
