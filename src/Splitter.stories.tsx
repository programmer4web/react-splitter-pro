import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Paper, Typography } from '@mui/material';
import Splitter from './Splitter';

const meta = {
  title: 'Components/Splitter',
  component: Splitter,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Splitter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ControlledLayout: Story = {
  render: () => {
    const [sizes, setSizes] = React.useState<(number | `${number}%`)[]>(['30%', '70%']);
    return (
      <div>
        <Typography sx={{ mb: 1 }}>Controlled sizes: {sizes.join(', ')}</Typography>
        <Splitter sizes={sizes} onSizesChange={(next) => setSizes(next)} sx={{ height: 420 }}>
          <Splitter.Panel id="navigation" minSize="20%">
            <Paper variant="outlined" sx={{ height: '100%', p: 2 }}>Navigation</Paper>
          </Splitter.Panel>
          <Splitter.Panel id="workspace" minSize="30%">
            <Paper variant="outlined" sx={{ height: '100%', p: 2 }}>Workspace</Paper>
          </Splitter.Panel>
        </Splitter>
      </div>
    );
  },
};

export const HorizontalLayout: Story = {
  render: () => (
    <Splitter sx={{ height: 420, p: 2, gap: 2 }}>
      <Splitter.Panel id="navigation" defaultSize="24%">
        <Paper variant="outlined" sx={{ height: '100%', p: 2 }}>
          <Typography variant="h6">Navigation</Typography>
          <Typography color="text.secondary">Project files</Typography>
        </Paper>
      </Splitter.Panel>
      <Splitter.Panel id="editor">
        <Paper variant="outlined" sx={{ height: '100%', p: 2 }}>
          <Typography variant="h6">Editor</Typography>
          <Typography color="text.secondary">Main workspace</Typography>
        </Paper>
      </Splitter.Panel>
      <Splitter.Panel id="details" defaultSize="22%">
        <Paper variant="outlined" sx={{ height: '100%', p: 2 }}>
          <Typography variant="h6">Details</Typography>
          <Typography color="text.secondary">Properties and output</Typography>
        </Paper>
      </Splitter.Panel>
    </Splitter>
  ),
};

export const NestedStressLayout: Story = {
  render: () => (
    <Splitter sx={{ height: 520, p: 1 }}>
      <Splitter.Panel id="left" defaultSize="38%" minSize="20%">
        <HeavyGrid />
      </Splitter.Panel>
      <Splitter.Panel id="right" defaultSize="62%" minSize="30%">
        <Splitter orientation="vertical" sx={{ height: '100%' }}>
          <Splitter.Panel id="top" defaultSize="55%"><HeavyGrid label="Top stress child" /></Splitter.Panel>
          <Splitter.Panel id="bottom" defaultSize="45%"><HeavyGrid label="Bottom stress child" /></Splitter.Panel>
        </Splitter>
      </Splitter.Panel>
    </Splitter>
  ),
};

function HeavyGrid({ label = 'Heavy stress child' }: { label?: string }) {
  return (
    <div style={{ height: '100%', overflow: 'auto', padding: 12 }}>
      <strong>{label}</strong>
      <div>{Array.from({ length: 400 }, (_, index) => (
        <div key={index} style={{ height: 18, borderBottom: '1px solid rgba(127,127,127,.12)' }}>{index + 1}</div>
      ))}</div>
    </div>
  );
}

export const VerticalLayout: Story = {
  render: () => (
    <Splitter orientation="vertical" sx={{ height: 500, p: 2, gap: 2 }}>
      <Splitter.Panel id="preview" defaultSize="65%">
        <Paper variant="outlined" sx={{ height: '100%', p: 2 }}>
          <Typography variant="h6">Preview</Typography>
        </Paper>
      </Splitter.Panel>
      <Splitter.Panel id="console">
        <Paper variant="outlined" sx={{ height: '100%', p: 2 }}>
          <Typography variant="h6">Console</Typography>
        </Paper>
      </Splitter.Panel>
    </Splitter>
  ),
};
