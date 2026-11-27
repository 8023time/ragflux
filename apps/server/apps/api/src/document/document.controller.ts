/**
 * 文档上传登记、预览下载、解析进度。解析本身由 Worker 执行。
 */
import { Body, Controller, Delete, Get, Param, Post, Put, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { ParseIdPipe } from '@libs/shared/common';
import { AuthGuard } from '@libs/shared/auth';
import { BatchDocumentStatusDto } from './dto/batch-document-status.dto.js';
import { CreateUploadUrlDto } from './dto/create-upload-url.dto.js';
import { RegisterDocumentDto } from './dto/register-document.dto.js';
import { UpdateDocumentDto } from './dto/update-document.dto.js';
import { DocumentService } from './document.service.js';

@Controller()
@UseGuards(AuthGuard)
export class DocumentController {
  constructor(private readonly documentService: DocumentService) {}

  @Post('documents/upload-url')
  createUploadUrl(@Req() req: Request, @Body() body: CreateUploadUrlDto) {
    return this.documentService.createUploadUrl(req.user.userId, body);
  }

  @Post('documents/batch-status')
  batchStatus(@Req() req: Request, @Body() body: BatchDocumentStatusDto) {
    return this.documentService.batchStatus(req.user.userId, body);
  }

  @Get('datasets/:datasetId/documents')
  list(@Req() req: Request, @Param('datasetId', ParseIdPipe) datasetId: string) {
    return this.documentService.list(req.user.userId, datasetId);
  }

  @Post('datasets/:datasetId/documents')
  register(@Req() req: Request, @Param('datasetId', ParseIdPipe) datasetId: string, @Body() body: RegisterDocumentDto) {
    return this.documentService.register(req.user.userId, datasetId, body);
  }

  @Get('documents/:documentId/preview')
  preview(@Req() req: Request, @Param('documentId', ParseIdPipe) documentId: string) {
    return this.documentService.preview(req.user.userId, documentId);
  }

  @Get('documents/:documentId/download')
  download(@Req() req: Request, @Param('documentId', ParseIdPipe) documentId: string) {
    return this.documentService.download(req.user.userId, documentId);
  }

  @Get('documents/:documentId/progress')
  progress(@Req() req: Request, @Param('documentId', ParseIdPipe) documentId: string) {
    return this.documentService.progress(req.user.userId, documentId);
  }

  @Post('documents/:documentId/parse')
  parse(@Req() req: Request, @Param('documentId', ParseIdPipe) documentId: string) {
    return this.documentService.parse(req.user.userId, documentId);
  }

  @Post('documents/:documentId/stop')
  stop(@Req() req: Request, @Param('documentId', ParseIdPipe) documentId: string) {
    return this.documentService.stop(req.user.userId, documentId);
  }

  @Get('documents/:documentId')
  detail(@Req() req: Request, @Param('documentId', ParseIdPipe) documentId: string) {
    return this.documentService.detail(req.user.userId, documentId);
  }

  @Put('documents/:documentId')
  update(@Req() req: Request, @Param('documentId', ParseIdPipe) documentId: string, @Body() body: UpdateDocumentDto) {
    return this.documentService.update(req.user.userId, documentId, body);
  }

  @Delete('documents/:documentId')
  remove(@Req() req: Request, @Param('documentId', ParseIdPipe) documentId: string) {
    return this.documentService.remove(req.user.userId, documentId);
  }
}
