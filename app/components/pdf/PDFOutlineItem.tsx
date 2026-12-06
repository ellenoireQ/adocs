'use client';

import { useState } from 'react';
import {
  ListItemButton,
  ListItemText,
  Collapse,
  Box,
  CircularProgress,
} from '@mui/material';
import type { PDFOutlineNode } from '../../types/pdf.types';
import { ChevronUp as ExpandLess, ChevronDown as ExpandMore, ChevronRight } from 'lucide-react';

interface PDFOutlineItemProps {
  node: PDFOutlineNode;
  level: number;
  onNavigate: (dest: string | unknown[] | null) => Promise<void>;
}

export default function PDFOutlineItem({ node, level, onNavigate }: PDFOutlineItemProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);
  const hasChildren = node.items && node.items.length > 0;

  const handleClick = async () => {
    if (hasChildren) {
      setIsOpen(!isOpen);
    }
    
    if (node.dest || node.url) {
      setIsNavigating(true);
      try {
        await onNavigate(node.dest);
      } finally {
        setIsNavigating(false);
      }
    }
  };

  const textStyle: React.CSSProperties = {
    fontWeight: node.bold ? 'bold' : 'normal',
    fontStyle: node.italic ? 'italic' : 'normal',
  };

  return (
    <>
      <ListItemButton
        onClick={handleClick}
        sx={{
          pl: 2 + level * 2,
          py: 0.5,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', width: '100%', gap: 0.5 }}>
          {hasChildren ? (
            isOpen ? <ExpandLess size={18}  strokeWidth={1.75}/> : <ExpandMore size={18}  strokeWidth={1.75}/>
          ) : (
            <ChevronRight size={18} style={{ opacity: 0.3 }} strokeWidth={1.75}/>
          )}
          
          <ListItemText
            primary={node.title}
            slotProps={{
              primary: {
                variant: 'body2',
                noWrap: true,
                style: textStyle,
              },
            }}
          />
          
          {isNavigating && <CircularProgress size={16} />}
        </Box>
      </ListItemButton>

      {hasChildren && (
        <Collapse in={isOpen} timeout="auto" unmountOnExit>
          <Box>
            {node.items.map((childNode, index) => (
              <PDFOutlineItem
                key={index}
                node={childNode}
                level={level + 1}
                onNavigate={onNavigate}
              />
            ))}
          </Box>
        </Collapse>
      )}
    </>
  );
}
