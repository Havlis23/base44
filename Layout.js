
import React from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Building2, Home, Plus, User, Search, LogOut, Handshake } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { User as UserEntity } from "@/entities/User";

const navigationItems = [
  {
    title: "Dashboard",
    url: createPageUrl("Dashboard"),
    icon: Home,
  },
  {
    title: "Veřejné tržiště",
    url: createPageUrl("VerejneTrziste"),
    icon: Search,
  },
  {
    title: "Nový projekt",
    url: createPageUrl("NovyProjekt"),
    icon: Plus,
  },
];

const partnerNavigationItems = [
    {
        title: "Partnerský portál",
        url: createPageUrl("AffiliateDashboard"),
        icon: Handshake,
    },
];

export default function Layout({ children, currentPageName }) {
  const location = useLocation();
  const [user, setUser] = React.useState(null);
  const [isLoading, setIsLoading] = React.useState(true);

  React.useEffect(() => {
    // Capture referral code from URL and store it in localStorage
    const params = new URLSearchParams(window.location.search);
    const refCode = params.get('ref');
    if (refCode) {
      localStorage.setItem('referralCode', refCode);
    }
    
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const currentUser = await UserEntity.me();
      setUser(currentUser);
    } catch (error) {
      // Uživatel není přihlášen
    }
    setIsLoading(false);
  };

  const handleLogout = async () => {
    await UserEntity.logout();
    setUser(null);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-900"></div>
      </div>
    );
  }

  // Veřejné stránky bez layoutu
  if (!user && (currentPageName === "VerejneTrziste" || currentPageName === "DetailProjektu")) {
    return (
      <div className="min-h-screen bg-slate-50">
        <style>{`
          :root {
            --primary: #003366;
            --accent: #D4AF37;
            --background: #F0F2F5;
            --surface: #ffffff;
            --text: #1a1a1a;
            --text-secondary: #666666;
          }
        `}</style>
        <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <Link to={createPageUrl("VerejneTrziste")} className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-r from-blue-900 to-blue-700 rounded-2xl flex items-center justify-center">
                  <Building2 className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-blue-900">Realitní Tržiště</h1>
                </div>
              </Link>
              <nav className="flex items-center gap-4">
                <Link to={createPageUrl("VerejneTrziste")}>
                  <Button variant="ghost" className="text-gray-700">
                    Tržiště
                  </Button>
                </Link>
                <Button 
                  onClick={() => UserEntity.login()} 
                  className="bg-blue-900 hover:bg-blue-800 text-white rounded-xl"
                >
                  Přihlásit se
                </Button>
              </nav>
            </div>
          </div>
        </header>
        {children}
      </div>
    );
  }

  // Přihlašovací stránka pro nepřihlášené uživatele
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <style>{`
          :root {
            --primary: #003366;
            --accent: #D4AF37;
            --background: #F0F2F5;
            --surface: #ffffff;
            --text: #1a1a1a;
            --text-secondary: #666666;
          }
        `}</style>
        <div className="w-full max-w-md p-8 bg-white rounded-3xl shadow-xl">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-gradient-to-r from-blue-900 to-blue-700 rounded-3xl flex items-center justify-center mx-auto mb-4">
              <Building2 className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-blue-900 mb-2">Realitní Tržiště</h1>
            <p className="text-gray-600">Připojte se k našemu B2B tržišti</p>
          </div>
          <Button 
            onClick={() => UserEntity.login()} 
            className="w-full bg-blue-900 hover:bg-blue-800 text-white py-3 rounded-2xl"
          >
            Přihlásit se přes Google
          </Button>
          <div className="mt-6 text-center">
            <Link to={createPageUrl("VerejneTrziste")}>
              <Button variant="ghost" className="text-blue-700">
                Prohlížet veřejné tržiště
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-slate-50">
        <style>{`
          :root {
            --primary: #003366;
            --accent: #D4AF37;
            --background: #F0F2F5;
            --surface: #ffffff;
            --text: #1a1a1a;
            --text-secondary: #666666;
          }
        `}</style>
        <Sidebar className="border-r border-gray-200">
          <SidebarHeader className="border-b border-gray-200 p-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-r from-blue-900 to-blue-700 rounded-2xl flex items-center justify-center">
                <Building2 className="w-7 h-7 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-blue-900">Realitní Tržiště</h2>
                <p className="text-sm text-gray-500">B2B platforma</p>
              </div>
            </div>
          </SidebarHeader>
          
          <SidebarContent className="p-4">
            <SidebarGroup>
              <SidebarGroupLabel className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-3 py-2">
                Navigace
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {navigationItems.map((item) => (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton 
                        asChild 
                        className={`hover:bg-blue-50 hover:text-blue-800 transition-all duration-200 rounded-xl mb-1 ${
                          location.pathname === item.url ? 'bg-blue-50 text-blue-800 border border-blue-200' : ''
                        }`}
                      >
                        <Link to={item.url} className="flex items-center gap-3 px-4 py-3">
                          <item.icon className="w-5 h-5" />
                          <span className="font-medium">{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
            
            <SidebarGroup>
                <SidebarGroupLabel className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-3 py-2 mt-4">
                    Partnerství
                </SidebarGroupLabel>
                <SidebarGroupContent>
                    <SidebarMenu>
                        {partnerNavigationItems.map((item) => (
                            <SidebarMenuItem key={item.title}>
                                <SidebarMenuButton 
                                    asChild 
                                    className={`hover:bg-blue-50 hover:text-blue-800 transition-all duration-200 rounded-xl mb-1 ${
                                    location.pathname === item.url ? 'bg-blue-50 text-blue-800 border border-blue-200' : ''
                                    }`}
                                >
                                    <Link to={item.url} className="flex items-center gap-3 px-4 py-3">
                                        <item.icon className="w-5 h-5" />
                                        <span className="font-medium">{item.title}</span>
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                        ))}
                    </SidebarMenu>
                </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>

          <SidebarFooter className="border-t border-gray-200 p-6">
            <SidebarGroup>
                <SidebarGroupLabel className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-3 pb-2">
                    Profil
                </SidebarGroupLabel>
            </SidebarGroup>
            <Link 
              to={createPageUrl("Profil")} 
              className={`flex items-center gap-3 mb-3 p-2 rounded-xl hover:bg-blue-50 transition-colors ${
                location.pathname === createPageUrl("Profil") ? 'bg-blue-50' : ''
              }`}
            >
              <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                <User className="w-5 h-5 text-gray-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-900 text-sm truncate">
                  {user.jmeno || user.email}
                </p>
                <p className="text-xs text-gray-500 truncate">{user.email}</p>
              </div>
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              className="w-full text-gray-600 hover:text-gray-800 border-gray-200 rounded-xl"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Odhlásit se
            </Button>
          </SidebarFooter>
        </Sidebar>

        <main className="flex-1 flex flex-col">
          <header className="bg-white border-b border-gray-200 px-6 py-4 md:hidden">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="hover:bg-gray-100 p-2 rounded-xl transition-colors duration-200" />
              <h1 className="text-xl font-semibold text-blue-900">Realitní Tržiště</h1>
            </div>
          </header>
          <div className="flex-1 overflow-auto">
            {children}
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}
