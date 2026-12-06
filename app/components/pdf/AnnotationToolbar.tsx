'use client';

import {
  Box,
  ToggleButtonGroup,
  ToggleButton,
  Divider,
  Select,
  MenuItem,
  Tooltip,
  IconButton,
  Paper,
} from '@mui/material';
import {
  Highlight,
  FormatUnderlined,
  FormatStrikethrough,
  Draw,
  RectangleOutlined,
  CircleOutlined,
  ArrowForward,
  TextFields,
  Delete,
  Save,
  PanTool,
} from '@mui/icons-material';
import { useAnnotations } from '../../context/AnnotationContext';
import { AnnotationType, AnnotationColor, ANNOTATION_COLORS } from '../../types/annotation.types';

export default function AnnotationToolbar() {
  const {
    currentTool,
    setAnnotationType,
    setAnnotationColor,
    selectedAnnotationId,
    deleteAnnotation,
    exportAnnotations,
  } = useAnnotations();

  const handleToolChange = (_event: React.MouseEvent<HTMLElement>, value: AnnotationType | null) => {
    setAnnotationType(value);
  };

  const handleColorChange = (event: { target: { value: string } }) => {
    setAnnotationColor(event.target.value as AnnotationColor);
  };

  const handleDelete = () => {
    if (selectedAnnotationId) {
      deleteAnnotation(selectedAnnotationId);
    }
  };

  const handleExport = () => {
    const json = exportAnnotations();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `annotations-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Paper
      elevation={2}
      sx={{
        p: 1,
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        bgcolor: 'background.paper',
        borderRadius: 1,
      }}
    >
      {/* Selection tool */}
      <ToggleButtonGroup
        value={currentTool.type}
        exclusive
        onChange={handleToolChange}
        size="small"
      >
        <ToggleButton value={null as unknown as string}>
          <Tooltip title="Select / Pan">
            <PanTool fontSize="small" />
          </Tooltip>
        </ToggleButton>
      </ToggleButtonGroup>

      <Divider orientation="vertical" flexItem />

      {/* Text markup tools */}
      <ToggleButtonGroup
        value={currentTool.type}
        exclusive
        onChange={handleToolChange}
        size="small"
      >
        <ToggleButton value="highlight">
          <Tooltip title="Highlight">
            <Highlight fontSize="small" />
          </Tooltip>
        </ToggleButton>
        <ToggleButton value="underline">
          <Tooltip title="Underline">
            <FormatUnderlined fontSize="small" />
          </Tooltip>
        </ToggleButton>
        <ToggleButton value="strikethrough">
          <Tooltip title="Strikethrough">
            <FormatStrikethrough fontSize="small" />
          </Tooltip>
        </ToggleButton>
      </ToggleButtonGroup>

      <Divider orientation="vertical" flexItem />

      {/* Drawing tools */}
      <ToggleButtonGroup
        value={currentTool.type}
        exclusive
        onChange={handleToolChange}
        size="small"
      >
        <ToggleButton value="freehand">
          <Tooltip title="Freehand Draw">
            <Draw fontSize="small" />
          </Tooltip>
        </ToggleButton>
        <ToggleButton value="rectangle">
          <Tooltip title="Rectangle">
            <RectangleOutlined fontSize="small" />
          </Tooltip>
        </ToggleButton>
        <ToggleButton value="circle">
          <Tooltip title="Circle">
            <CircleOutlined fontSize="small" />
          </Tooltip>
        </ToggleButton>
        <ToggleButton value="arrow">
          <Tooltip title="Arrow">
            <ArrowForward fontSize="small" />
          </Tooltip>
        </ToggleButton>
      </ToggleButtonGroup>

      <Divider orientation="vertical" flexItem />

      {/* Text annotation */}
      <ToggleButtonGroup
        value={currentTool.type}
        exclusive
        onChange={handleToolChange}
        size="small"
      >
        <ToggleButton value="text">
          <Tooltip title="Text Note">
            <TextFields fontSize="small" />
          </Tooltip>
        </ToggleButton>
      </ToggleButtonGroup>

      <Divider orientation="vertical" flexItem />

      {/* Color picker */}
      <Select
        value={currentTool.color}
        onChange={handleColorChange}
        size="small"
        sx={{ minWidth: 100 }}
        renderValue={(value) => (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box
              sx={{
                width: 16,
                height: 16,
                borderRadius: '50%',
                bgcolor: ANNOTATION_COLORS[value as AnnotationColor],
                border: '1px solid',
                borderColor: 'divider',
              }}
            />
            {value}
          </Box>
        )}
      >
        {Object.entries(ANNOTATION_COLORS).map(([colorName, colorValue]) => (
          <MenuItem key={colorName} value={colorName}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Box
                sx={{
                  width: 16,
                  height: 16,
                  borderRadius: '50%',
                  bgcolor: colorValue,
                  border: '1px solid',
                  borderColor: 'divider',
                }}
              />
              {colorName}
            </Box>
          </MenuItem>
        ))}
      </Select>

      <Box sx={{ flexGrow: 1 }} />

      {/* Actions */}
      <Tooltip title="Delete selected">
        <span>
          <IconButton
            size="small"
            onClick={handleDelete}
            disabled={!selectedAnnotationId}
          >
            <Delete fontSize="small" />
          </IconButton>
        </span>
      </Tooltip>

      <Tooltip title="Export annotations">
        <IconButton size="small" onClick={handleExport}>
          <Save fontSize="small" />
        </IconButton>
      </Tooltip>
    </Paper>
  );
}
