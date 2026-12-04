import '@mantine/core/styles.css';

import React from 'react';
import { ColorSchemeScript, mantineHtmlProps, MantineProvider } from '@mantine/core';
import { theme } from '../theme';
import { AuthProvider } from '../context/AuthContext';
import { QueueProvider } from '../context/QueueContext';
import AppFrame from '../components/AppFrame/AppFrame';
import { FilamentsProvider } from '../context/FilamentsContext';
import { ProductsProvider } from '../context/ProductsContext';
import { OrdersProvider } from '../context/OrdersContext';

export const metadata = {
  title: 'Karaoke Machine',
  description: 'Managing 3D print orders: filaments, products and orders.',
};

export default function RootLayout({ children }: { children: any }) {
  return (
    <html lang="en" {...mantineHtmlProps}>
      <head>
        <ColorSchemeScript defaultColorScheme="auto" />
        <link rel="shortcut icon" href="/favicon.svg" />
        <meta
          name="viewport"
          content="minimum-scale=1, initial-scale=1, width=device-width, user-scalable=no"
        />
      </head>
      <body>
        <MantineProvider theme={theme} defaultColorScheme="auto">
          <AuthProvider>
            <ProductsProvider>
              <FilamentsProvider>
                <OrdersProvider>
                  <QueueProvider>
                    <AppFrame>
                      {children}
                    </AppFrame>
                  </QueueProvider>
                </OrdersProvider>
              </FilamentsProvider>
            </ProductsProvider>
          </AuthProvider>
        </MantineProvider>
      </body>
    </html>
  );
}