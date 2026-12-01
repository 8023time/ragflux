import { Box } from '@mantine/core';
import { useState } from 'react';
import { RagFluxFailedState, RagFluxLoadingState } from '@/components/RagFluxState';
import { cn } from '@/utils/class-name';

export interface VideoPreviewProps {
  url: string;
  className?: string;
}

export function VideoPreview({ url, className }: VideoPreviewProps) {
  const [currentUrl, setCurrentUrl] = useState(url);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  if (currentUrl !== url) {
    setCurrentUrl(url);
    setLoading(true);
    setFailed(false);
  }

  return (
    <Box className={cn('relative h-full min-h-0 w-full overflow-hidden', className)}>
      {!failed && (
        <video
          key={url}
          src={url}
          controls
          className={cn('h-full w-full object-contain', loading && 'invisible')}
          onLoadedData={() => setLoading(false)}
          onError={() => {
            setLoading(false);
            setFailed(true);
          }}
        />
      )}
      {loading && !failed && <RagFluxLoadingState className="absolute inset-0 z-10 bg-(--mantine-color-body)" />}
      {failed && <RagFluxFailedState className="absolute inset-0 h-full" description="视频预览失败" />}
    </Box>
  );
}
