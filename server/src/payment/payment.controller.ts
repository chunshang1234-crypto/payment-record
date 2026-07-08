import { Controller, Post, Get, UploadedFile, UseInterceptors, Query } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { PaymentService } from './payment.service';
import { memoryStorage } from 'multer';

@Controller('payment')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  /**
   * 上传收款图片并识别
   */
  @Post('upload')
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage() }))
  async uploadPaymentImage(@UploadedFile() file: Express.Multer.File) {
    console.log('收到上传请求:', file?.originalname, file?.mimetype);
    
    if (!file) {
      return { code: 400, msg: '请上传图片文件', data: null };
    }

    const result = await this.paymentService.processPaymentImage(file);
    
    return { code: 200, msg: 'success', data: result };
  }

  /**
   * 获取今日汇总
   */
  @Get('today-summary')
  async getTodaySummary() {
    const summary = await this.paymentService.getTodaySummary();
    
    return { code: 200, msg: 'success', data: summary };
  }

  /**
   * 获取汇总统计
   */
  @Get('summary')
  async getSummary(
    @Query('type') type: 'week' | 'month' | 'custom',
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const summary = await this.paymentService.getSummary(type, startDate, endDate);
    
    return { code: 200, msg: 'success', data: summary };
  }
}