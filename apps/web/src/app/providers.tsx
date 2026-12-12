import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { CustomerAuthProvider } from "@/auth/customerAuth";
import { ThemeProvider } from "@/theme/ThemeProvider";

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={client}>
      <ThemeProvider>
        <CustomerAuthProvider>{children}</CustomerAuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
