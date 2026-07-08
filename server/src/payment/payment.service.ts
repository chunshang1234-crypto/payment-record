import { Injectable } from '@nestjs/common';
import { LLMClient, Config, S3Storage } from 'coze-coding-dev-sdk';

export interface PaymentRecord {
  id: string;
  收款码: string;
  日期: string;
  金额: number;
  商户单号?: string; // 新增：商户单号
  imageUrl: string;
  imageKey: string;
  createdAt: Date;
}

@Injectable()
export class PaymentService {
  private records: PaymentRecord[] = [];
  private llmClient: LLMClient;
  private storage: S3Storage;

  constructor() {
    const config = new Config();
    this.llmClient = new LLMClient(config);

    this.storage = new S3Storage({
      endpointUrl: process.env.COZE_BUCKET_ENDPOINT_URL || '',
      accessKey: '',
      secretKey: '',
      bucketName: process.env.COZE_BUCKET_NAME || '',
      region: 'cn-beijing',
    });
  }

  /**
   * 处理收款图片：上传 + AI识别 + 存储
   */
  async processPaymentImage(file: Express.Multer.File) {
    // 1. 上传图片到对象存储
    const fileKey = await this.storage.uploadFile({
      fileContent: file.buffer,
      fileName: `payments/${Date.now()}_${file.originalname}`,
      contentType: file.mimetype,
    });

    // 2. 生成可访问的 URL
    const imageUrl = await this.storage.generatePresignedUrl({
      key: fileKey,
      expireTime: 86400 * 30, // 30天有效期
    });

    console.log('图片已上传:', { fileKey, imageUrl });

    // 3. 调用大模型识别图片内容
    const recognitionResult = await this.recognizePaymentImage(imageUrl);

    console.log('AI识别结果:', recognitionResult);

    // 4. 检查商户单号是否重复
    const merchantOrderNo = recognitionResult.商户单号;
    if (merchantOrderNo && this.records.some(r => r.商户单号 === merchantOrderNo)) {
      console.log('商户单号重复，跳过存储:', merchantOrderNo);
      return {
        duplicate: true,
        merchantOrderNo,
        message: '该商户单号已存在，跳过重复记录',
      };
    }

    // 5. 存储记录
    const record: PaymentRecord = {
      id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      收款码: recognitionResult.收款码,
      日期: recognitionResult.日期,
      金额: recognitionResult.金额,
      商户单号: merchantOrderNo,
      imageUrl,
      imageKey: fileKey,
      createdAt: new Date(),
    };

    this.records.push(record);

    return { duplicate: false, record };
  }

  /**
   * 调用大模型识别图片内容
   */
  private async recognizePaymentImage(imageUrl: string) {
    try {
      const messages: any[] = [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: '请识别这张收款截图，提取以下信息：收款码名称（收款码A/B/C/D）、交易日期（YYYY-MM-DD格式）、刷卡金额（数字）、商户单号（如果有）。请以JSON格式返回：{"收款码":"收款码A","日期":"2024-01-15","金额":500.00,"商户单号":"12345678"}。如果图片中没有商户单号，请返回空字符串或不包含该字段。',
            },
            {
              type: 'image_url',
              image_url: {
                url: imageUrl,
                detail: 'high',
              },
            },
          ],
        },
      ];

      const response = await this.llmClient.invoke(messages, {
        model: 'doubao-seed-1-8-251228',
        temperature: 0.3,
      });

      console.log('大模型返回:', response.content);

      // 解析JSON结果
      const jsonMatch = response.content.match(/\{[^}]+\}/);
      if (jsonMatch) {
        const result = JSON.parse(jsonMatch[0]);
        
        // 验证并修正数据
        return {
          收款码: result.收款码 || '收款码A',
          日期: result.日期 || new Date().toISOString().split('T')[0],
          金额: parseFloat(result.金额) || 0,
          商户单号: result.商户单号 || '',
        };
      }

      // 如果无法解析，返回默认值
      return {
        收款码: '收款码A',
        日期: new Date().toISOString().split('T')[0],
        金额: 0,
        商户单号: '',
      };
    } catch (error) {
      console.error('AI识别失败:', error);
      
      // 识别失败时返回默认值
      return {
        收款码: '收款码A',
        日期: new Date().toISOString().split('T')[0],
        金额: 0,
        商户单号: '',
      };
    }
  }

  /**
   * 获取今日汇总
   */
  async getTodaySummary() {
    const today = new Date().toISOString().split('T')[0];
    
    const todayRecords = this.records.filter(r => r.日期 === today);

    const summary = {
      收款码A: 0,
      收款码B: 0,
      收款码C: 0,
      收款码D: 0,
      total: 0,
      count: todayRecords.length,
    };

    todayRecords.forEach(record => {
      const amount = record.金额;
      summary.total += amount;
      
      if (record.收款码 === '收款码A') summary.收款码A += amount;
      else if (record.收款码 === '收款码B') summary.收款码B += amount;
      else if (record.收款码 === '收款码C') summary.收款码C += amount;
      else if (record.收款码 === '收款码D') summary.收款码D += amount;
    });

    return summary;
  }

  /**
   * 获取汇总统计（周/月/自定义区间）
   */
  async getSummary(type: 'week' | 'month' | 'custom', startDate?: string, endDate?: string) {
    let filterStartDate: Date;
    let filterEndDate: Date = new Date();

    if (type === 'week') {
      // 本周：从周一到今天
      const today = new Date();
      const dayOfWeek = today.getDay();
      const monday = new Date(today);
      monday.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
      monday.setHours(0, 0, 0, 0);
      filterStartDate = monday;
    } else if (type === 'month') {
      // 本月：从本月1号到今天
      const today = new Date();
      filterStartDate = new Date(today.getFullYear(), today.getMonth(), 1);
    } else if (type === 'custom' && startDate && endDate) {
      // 自定义区间
      filterStartDate = new Date(startDate);
      filterEndDate = new Date(endDate);
      filterEndDate.setHours(23, 59, 59, 999);
    } else {
      // 默认返回本周
      const today = new Date();
      const dayOfWeek = today.getDay();
      const monday = new Date(today);
      monday.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
      monday.setHours(0, 0, 0, 0);
      filterStartDate = monday;
    }

    // 筛选记录
    const filteredRecords = this.records.filter(r => {
      const recordDate = new Date(r.日期);
      return recordDate >= filterStartDate && recordDate <= filterEndDate;
    });

    // 统计各收款码金额
    const summary = {
      收款码A: { amount: 0, count: 0 },
      收款码B: { amount: 0, count: 0 },
      收款码C: { amount: 0, count: 0 },
      收款码D: { amount: 0, count: 0 },
      total: { amount: 0, count: filteredRecords.length },
    };

    filteredRecords.forEach(record => {
      const amount = record.金额;
      summary.total.amount += amount;

      if (record.收款码 === '收款码A') {
        summary.收款码A.amount += amount;
        summary.收款码A.count++;
      } else if (record.收款码 === '收款码B') {
        summary.收款码B.amount += amount;
        summary.收款码B.count++;
      } else if (record.收款码 === '收款码C') {
        summary.收款码C.amount += amount;
        summary.收款码C.count++;
      } else if (record.收款码 === '收款码D') {
        summary.收款码D.amount += amount;
        summary.收款码D.count++;
      }
    });

    return summary;
  }

  /**
   * 获取今日所有记录（用于前端显示）
   */
  async getTodayRecords() {
    const today = new Date().toISOString().split('T')[0];
    return this.records.filter(r => r.日期 === today);
  }

  /**
   * 删除记录
   */
  async deleteRecord(id: string) {
    const index = this.records.findIndex(r => r.id === id);
    if (index === -1) {
      return { success: false, message: '记录不存在' };
    }

    this.records.splice(index, 1);
    return { success: true, message: '记录已删除' };
  }

  /**
   * 获取记录详情（包含图片URL）
   */
  async getRecordById(id: string) {
    const record = this.records.find(r => r.id === id);
    if (!record) {
      return null;
    }

    // 重新生成图片URL（确保URL有效）
    const imageUrl = await this.storage.generatePresignedUrl({
      key: record.imageKey,
      expireTime: 86400 * 30, // 30天有效期
    });

    return {
      ...record,
      imageUrl,
    };
  }

  /**
   * 获取所有记录（按日期降序）
   */
  async getAllRecords() {
    // 按日期降序排序
    const sortedRecords = [...this.records].sort((a, b) => {
      return b.日期.localeCompare(a.日期);
    });

    return sortedRecords;
  }
}