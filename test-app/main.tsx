import React from 'react';
import { createRoot } from 'react-dom/client';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { Box } from '@mui/material';
import Splitter from '../src/Splitter';

const theme = createTheme();

function FluidDemo() {
  const [showThird, setShowThird] = React.useState(false);
  return (
    <>
      <button type="button" onClick={() => setShowThird((value) => !value)}>
        Toggle third panel
      </button>
      <section id="fluid-e2e" style={{ width: '100%', height: 300, marginTop: 24 }}>
        <Splitter>
          <Splitter.Panel id="fluid-left" defaultSize="50%" minSize="20%">
            <Box sx={{ p: 2 }}>Fluid left</Box>
          </Splitter.Panel>
          <Splitter.Panel id="fluid-right" defaultSize="50%" minSize="20%">
            <Box sx={{ p: 2 }}>Fluid right</Box>
          </Splitter.Panel>
          {showThird && (
            <Splitter.Panel id="fluid-third" defaultSize="20%" minSize="10%">
              <Box sx={{ p: 2 }}>Fluid third</Box>
            </Splitter.Panel>
          )}
        </Splitter>
      </section>
    </>
  );
}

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
        <FluidDemo />
        <section id="persist-e2e" style={{ width: 800, height: 300, marginTop: 24 }}>
          <Splitter persistKey="e2e-persist">
            <Splitter.Panel id="persist-left" defaultSize="40%" minSize="20%" maxSize="60%">
              <Box sx={{ p: 2 }}>Persist left</Box>
            </Splitter.Panel>
            <Splitter.Panel id="persist-right" defaultSize="60%" minSize="20%">
              <Box sx={{ p: 2 }}>Persist right</Box>
            </Splitter.Panel>
          </Splitter>
        </section>
        <section id="persist-vertical-e2e" style={{ width: 800, height: 400, marginTop: 24 }}>
          <Splitter orientation="vertical" persistKey="e2e-persist-vertical">
            <Splitter.Panel id="persist-top" defaultSize="40%" minSize="20%" maxSize="60%">
              <Box sx={{ p: 2 }}>Persist top</Box>
            </Splitter.Panel>
            <Splitter.Panel id="persist-bottom" defaultSize="60%" minSize="20%">
              <Box sx={{ p: 2 }}>Persist bottom</Box>
            </Splitter.Panel>
          </Splitter>
        </section>
      </main>
    </ThemeProvider>
  </React.StrictMode>,
);
