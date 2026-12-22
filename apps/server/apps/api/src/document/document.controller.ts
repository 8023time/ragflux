/**
 * 文档上传登记、预览下载、解析进度。解析本身由 Worker 执行。
 */
import { Body, Controller, Delete, Get, Param, Post, Put, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { ParseIdPipe } from '@libs/shared/common';
import { AuthGuard } from '@libs/shared/auth';
import { AbortMultipartDto } from './dto/abort-multipart.dto.js';
import { BatchDocumentStatusDto } from './dto/batch-document-status.dto.js';
import { CheckUploadDto } from './dto/check-upload.dto.js';
import { CompleteMultipartDto } from './dto/complete-multipart.dto.js';
import { CreateUploadUrlDto } from './dto/create-upload-url.dto.js';
import { InitMultipartDto } from './dto/init-multipart.dto.js';
import { ListMultipartPartsDto } from './dto/list-multipart-parts.dto.js';
import { RegisterDocumentDto } from './dto/register-document.dto.js';
import { SignMultipartPartsDto } from './dto/sign-multipart-parts.dto.js';
import { UpdateDocumentDto } from './dto/update-document.dto.js';
import { DocumentService } from './document.service.js';

@Controller()
@UseGuards(AuthGuard)
export class DocumentController {
  constructor(private readonly documentService: DocumentService) {}

  /** POST /documents/upload-url */
  @Post('documents/upload-url')
  createUploadUrl(@Req() req: Request, @Body() body: CreateUploadUrlDto) {
    return this.documentService.createUploadUrl(req.user.userId, body);
  }

  /** POST /documents/uploads/check */
  @Post('documents/uploads/check')
  checkUpload(@Req() req: Request, @Body() body: CheckUploadDto) {
    return this.documentService.checkUpload(req.user.userId, body);
  }

  /** POST /documents/uploads/multipart */
  @Post('documents/uploads/multipart')
  initMultipart(@Req() req: Request, @Body() body: InitMultipartDto) {
    return this.documentService.initMultipart(req.user.userId, body);
  }

  /** POST /documents/uploads/multipart/sign */
  @Post('documents/uploads/multipart/sign')
  signMultipartParts(@Req() req: Request, @Body() body: SignMultipartPartsDto) {
    return this.documentService.signMultipartParts(req.user.userId, body);
  }

  /** POST /documents/uploads/multipart/parts */
  @Post('documents/uploads/multipart/parts')
  listMultipartParts(@Req() req: Request, @Body() body: ListMultipartPartsDto) {
    return this.documentService.listMultipartParts(req.user.userId, body);
  }

  /** POST /documents/uploads/multipart/complete */
  @Post('documents/uploads/multipart/complete')
  completeMultipart(@Req() req: Request, @Body() body: CompleteMultipartDto) {
    return this.documentService.completeMultipart(req.user.userId, body);
  }

  /** POST /documents/uploads/multipart/abort */
  @Post('documents/uploads/multipart/abort')
  abortMultipart(@Req() req: Request, @Body() body: AbortMultipartDto) {
    return this.documentService.abortMultipart(req.user.userId, body);
  }

  /** POST /documents/batch-status */
  @Post('documents/batch-status')
  batchStatus(@Req() req: Request, @Body() body: BatchDocumentStatusDto) {
    return this.documentService.batchStatus(req.user.userId, body);
  }

  /** GET /dataset/:datasetId/documents */
  @Get('dataset/:datasetId/documents')
  list(@Req() req: Request, @Param('datasetId', ParseIdPipe) datasetId: string) {
    return this.documentService.list(req.user.userId, datasetId);
  }

  /** POST /dataset/:datasetId/documents */
  @Post('dataset/:datasetId/documents')
  register(@Req() req: Request, @Param('datasetId', ParseIdPipe) datasetId: string, @Body() body: RegisterDocumentDto) {
    return this.documentService.register(req.user.userId, datasetId, body);
  }

  /** GET /documents/:documentId/preview */
  @Get('documents/:documentId/preview')
  preview(@Req() req: Request, @Param('documentId', ParseIdPipe) documentId: string) {
    return this.documentService.preview(req.user.userId, documentId);
  }

  /** GET /documents/:documentId/download */
  @Get('documents/:documentId/download')
  download(@Req() req: Request, @Param('documentId', ParseIdPipe) documentId: string) {
    return this.documentService.download(req.user.userId, documentId);
  }

  /** GET /documents/:documentId/progress */
  @Get('documents/:documentId/progress')
  progress(@Req() req: Request, @Param('documentId', ParseIdPipe) documentId: string) {
    return this.documentService.progress(req.user.userId, documentId);
  }

  /** POST /documents/:documentId/parse */
  @Post('documents/:documentId/parse')
  parse(@Req() req: Request, @Param('documentId', ParseIdPipe) documentId: string) {
    return this.documentService.parse(req.user.userId, documentId);
  }

  /** POST /documents/:documentId/stop */
  @Post('documents/:documentId/stop')
  stop(@Req() req: Request, @Param('documentId', ParseIdPipe) documentId: string) {
    return this.documentService.stop(req.user.userId, documentId);
  }

  /** GET /documents/:documentId */
  @Get('documents/:documentId')
  detail(@Req() req: Request, @Param('documentId', ParseIdPipe) documentId: string) {
    return this.documentService.detail(req.user.userId, documentId);
  }

  /** PUT /documents/:documentId */
  @Put('documents/:documentId')
  update(@Req() req: Request, @Param('documentId', ParseIdPipe) documentId: string, @Body() body: UpdateDocumentDto) {
    return this.documentService.update(req.user.userId, documentId, body);
  }

  /** DELETE /documents/:documentId */
  @Delete('documents/:documentId')
  remove(@Req() req: Request, @Param('documentId', ParseIdPipe) documentId: string) {
    return this.documentService.remove(req.user.userId, documentId);
  }
}
