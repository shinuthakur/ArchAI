import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

import { AuthProvider } from "@/contexts/AuthContext";
import { CartProvider } from "@/contexts/CartContext";
import { CartDrawer } from "@/components/CartDrawer";
import { ChatBot } from "@/components/ChatBot";

import Home from "./pages/Home";
import Upload from "./pages/Upload";
import Preview from "./pages/Preview";
import Marketplace from "./pages/Marketplace";
import TryInRoom from "./pages/TryInRoom";
import RoomIdeas from "./pages/RoomIdeas";
import Login from "./pages/Login";
import Checkout from "./pages/Checkout";
import NotFound from "./pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000,
    },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/upload" component={Upload} />
      <Route path="/preview/:uploadId" component={Preview} />
      <Route path="/marketplace" component={Marketplace} />
      <Route path="/try-in-room" component={TryInRoom} />
      <Route path="/room-ideas" component={RoomIdeas} />
      <Route path="/login" component={Login} />
      <Route path="/checkout" component={Checkout} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <CartProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <Router />
              <CartDrawer />
              <ChatBot />
            </WouterRouter>
            <Toaster />
          </CartProvider>
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
