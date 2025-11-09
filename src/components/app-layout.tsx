"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Folder,
  Home,
  FileArchive,
  Settings,
  Upload,
} from 'lucide-react';
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  SidebarInset,
} from '@/components/ui/sidebar';

export function AppLayout({ children }: { children: React.ReactNode }) {

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon" className="border-r">
        <SidebarHeader>
          <div className="flex items-center gap-2.5 p-2 justify-center">
              <FileArchive className="w-7 h-7 text-primary" />
              <span className="text-xl font-semibold font-headline group-data-[collapsible=icon]:hidden">
                KASUPDA OLD FILES
              </span>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            <NavItem icon={Home} href="/">Dashboard</NavItem>
            <NavItem icon={Folder} href="#">All Files</NavItem>
            <NavItem icon={Upload} href="#">Upload</NavItem>
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenu>
            <NavItem icon={Settings} href="#">Settings</NavItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}

function NavItem({ icon: Icon, href, children }: { icon: React.ElementType, href: string, children: React.ReactNode }) {
    const pathname = usePathname();
    const isActive = pathname === href;

    return (
        <SidebarMenuItem>
             <SidebarMenuButton asChild isActive={isActive} tooltip={{ children }} size="lg">
                <Link href={href}>
                    <Icon />
                    <span>{children}</span>
                </Link>
            </SidebarMenuButton>
        </SidebarMenuItem>
    )
}
