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

export const Empty: Story = {
  render: () => (
    <Splitter sx={{ height: 360, p: 2, gap: 2 }}>
      <Paper variant="outlined" sx={{ flex: 1, p: 2 }}>
        <Typography>Splitter scaffold</Typography>
      </Paper>
    </Splitter>
  ),
};
