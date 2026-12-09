import type { ReactElement, ReactNode } from 'react';
import { OverlayTrigger, Tooltip as BsTooltip } from 'react-bootstrap';
import type { OverlayTriggerProps } from 'react-bootstrap';

export interface TooltipProps {
  content: ReactNode;
  children: ReactElement;
  placement?: OverlayTriggerProps['placement'];
}

export const Tooltip = ({
  content,
  children,
  placement = 'top',
}: TooltipProps) => (
  <OverlayTrigger
    placement={placement}
    overlay={<BsTooltip>{content}</BsTooltip>}
  >
    {children}
  </OverlayTrigger>
);

Tooltip.displayName = 'Tooltip';
