import { Box, Image } from '@mantine/core';
import { useState } from 'react';
import { RagFluxFailedState, RagFluxLoadingState } from '@/components/RagFluxState';
import { cn } from '@/utils/class-name';

export interface ImagePreviewProps {
  url: string;
  className?: string;
}

export function ImagePreview({ url, className }: ImagePreviewProps) {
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
        <Image
          src={url}
          alt="文档预览"
          fit="contain"
          w="100%"
          h="100%"
          className={loading ? 'invisible' : undefined}
          onLoad={() => setLoading(false)}
          onError={() => {
            setLoading(false);
            setFailed(true);
          }}
        />
      )}
      {loading && !failed && <RagFluxLoadingState className="absolute inset-0 z-10 bg-(--mantine-color-body)" />}
      {failed && <RagFluxFailedState className="absolute inset-0 h-full" description="图片预览失败" />}
    </Box>
  );
}
