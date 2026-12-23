import { useEffect, useState, type ReactNode } from "react";
import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRoute,
} from "@tanstack/react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { Sparkles } from "lucide-react";
import appCss from "@/styles.css?url";
import { EnquiryModal } from "@/components/shared/EnquiryModal";
import { AiChatbotDrawer } from "@/components/shared/AiChatbotDrawer";
import { useCurrencyStore } from "@/store/currencyStore";
import { useUiStore } from "@/store/uiStore";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "FESHIA — Study Abroad & Institution Admission Platform" },
    ],
    links: [
      {
        rel: "icon",
        type: "image/png",
        href: "https://res.cloudinary.com/greenmouse-tech/image/upload/v1750764748/feshia%20Images/Logo_1_1_gzqz7i.png",
      },
      {
        rel: "apple-touch-icon",
        href: "https://res.cloudinary.com/greenmouse-tech/image/upload/v1750764748/feshia%20Images/Logo_1_1_gzqz7i.png",
      },
      { rel: "stylesheet", href: appCss },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap",
      },
    ],
  }),
  component: RootComponent,
});

function RootComponent() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
          },
        },
      }),
  );

  useEffect(() => {
    void useCurrencyStore.getState().initialize();
  }, []);

  return (
    <RootDocument>
      <QueryClientProvider client={queryClient}>
        <Outlet />
        <EnquiryModal />
        <AiChatbotDrawer />
        <FloatingChatButton />
        <Toaster position="top-right" richColors />
      </QueryClientProvider>
    </RootDocument>
  );
}

function FloatingChatButton() {
  const { isChatOpen, openChat } = useUiStore();
  if (isChatOpen) return null;
  return (
    <button
      type="button"
      onClick={openChat}
      className="fixed right-5 bottom-5 z-40 flex items-center gap-2 rounded-full bg-accent px-4 py-3 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-105 cursor-pointer"
      aria-label="Open FESHIA AI Assistant"
    >
      <Sparkles className="h-4 w-4" />
      <span className="hidden sm:inline">Ask FESHIA AI</span>
    </button>
  );
}

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}
