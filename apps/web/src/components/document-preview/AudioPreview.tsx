import { Box } from '@mantine/core';
import { useState } from 'react';
import { RagFluxFailedState, RagFluxLoadingState } from '@/components/RagFluxState';
import { cn } from '@/utils/class-name';

export interface AudioPreviewProps {
  url: string;
  className?: string;
}

export function AudioPreview({ url, className }: AudioPreviewProps) {
  const [currentUrl, setCurrentUrl] = useState(url);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  if (currentUrl !== url) {
    setCurrentUrl(url);
    setLoading(true);
    setFailed(false);
  }

  return (
    <Box className={cn('relative flex h-full min-h-0 w-full items-center justify-center px-4', className)}>
      {!failed && (
        <audio
          key={url}
          src={url}
          controls
          className={cn('w-full', loading && 'invisible')}
          onLoadedData={() => setLoading(false)}
          onError={() => {
            setLoading(false);
            setFailed(true);
          }}
        />
      )}
      {loading && !failed && <RagFluxLoadingState className="absolute inset-0 z-10 bg-(--mantine-color-body)" />}
      {failed && <RagFluxFailedState className="absolute inset-0 h-full" description="音频预览失败" />}
    </Box>
  );
}
