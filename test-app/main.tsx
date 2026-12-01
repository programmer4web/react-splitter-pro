import React from 'react';
import { createRoot } from 'react-dom/client';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { Box } from '@mui/material';
import Splitter from '../src/Splitter';

const theme = createTheme();

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <main>
        <section id="horizontal-e2e" style={{ width: 800, height: 300 }}>
          <Splitter>
            <Splitter.Panel id="left" defaultSize="40%" minSize="20%" maxSize="60%">
              <Box sx={{ p: 2 }}>Left pane</Box>
            </Splitter.Panel>
            <Splitter.Panel id="right" defaultSize="60%" minSize="20%">
              <Box sx={{ p: 2 }}>Right pane</Box>
            </Splitter.Panel>
          </Splitter>
        </section>

        <section id="vertical-e2e" style={{ width: 800, height: 400, marginTop: 24 }}>
          <Splitter orientation="vertical">
            <Splitter.Panel id="top" defaultSize="40%" minSize="20%" maxSize="60%">
              <Box sx={{ p: 2 }}>Top pane</Box>
            </Splitter.Panel>
            <Splitter.Panel id="bottom" defaultSize="60%" minSize="20%">
              <Box sx={{ p: 2 }}>Bottom pane</Box>
            </Splitter.Panel>
          </Splitter>
        </section>
      </main>
    </ThemeProvider>
  </React.StrictMode>,
);
