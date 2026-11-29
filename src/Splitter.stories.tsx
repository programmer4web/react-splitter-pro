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
