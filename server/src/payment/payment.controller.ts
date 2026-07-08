import { Controller, Post, Get, Delete, UploadedFile, UseInterceptors, Query, Param, HttpCode } from '@nestjs/common';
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
  @HttpCode(200)
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage() }))
  async uploadPaymentImage(@UploadedFile() file: Express.Multer.File) {
    console.log('收到上传请求:', file?.originalname, file?.mimetype);
    
    if (!file) {
      return { code: 400, msg: '请上传图片文件', data: null };
    }

    const result = await this.paymentService.processPaymentImage(file);
    
    // 如果是重复记录，返回特殊提示
    if (result.duplicate) {
      return { 
        code: 200, 
        msg: '重复记录已跳过', 
        data: { 
          duplicate: true,
          merchantOrderNo: result.merchantOrderNo,
          message: result.message,
        }
      };
    }
    
    return { code: 200, msg: 'success', data: result.record };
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
   * 获取今日所有记录
   */
  @Get('today-records')
  async getTodayRecords() {
    const records = await this.paymentService.getTodayRecords();
    
    return { code: 200, msg: 'success', data: records };
  }

  /**
   * 删除记录
   */
  @Delete('record/:id')
  @HttpCode(200)
  async deleteRecord(@Param('id') id: string) {
    const result = await this.paymentService.deleteRecord(id);
    
    return { code: 200, msg: result.message, data: result };
  }

  /**
   * 获取记录详情（包含图片URL）
   */
  @Get('record/:id')
  async getRecordById(@Param('id') id: string) {
    const record = await this.paymentService.getRecordById(id);
    
    if (!record) {
      return { code: 404, msg: '记录不存在', data: null };
    }
    
    return { code: 200, msg: 'success', data: record };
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

  /**
   * 获取所有记录
   */
  @Get('all-records')
  async getAllRecords() {
    const records = await this.paymentService.getAllRecords();
    
    return { code: 200, msg: 'success', data: records };
  }
}