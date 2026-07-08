import { View, Text } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Network } from '@/network';
import { CalendarDays } from 'lucide-react-taro';

interface SummaryData {
  收款码A: { amount: number; count: number };
  收款码B: { amount: number; count: number };
  收款码C: { amount: number; count: number };
  收款码D: { amount: number; count: number };
  total: { amount: number; count: number };
}

interface CustomRange {
  startDate: string;
  endDate: string;
}

const StatsPage = () => {
  const [summaryData, setSummaryData] = useState<SummaryData | null>(null);
  const [customRange, setCustomRange] = useState<CustomRange>({
    startDate: '',
    endDate: '',
  });
  const [loading, setLoading] = useState(false);

  // 获取汇总数据
  const fetchSummaryData = async (type: 'week' | 'month' | 'custom', range?: CustomRange) => {
    setLoading(true);
    try {
      let url = `/api/payment/summary?type=${type}`;

      if (type === 'custom' && range) {
        url += `&startDate=${range.startDate}&endDate=${range.endDate}`;
      }

      const res = await Network.request({
        url,
        method: 'GET',
      });

      console.log('汇总数据:', res.data);

      if (res.data && res.data.data) {
        setSummaryData(res.data.data);
      }
    } catch (error) {
      console.error('获取汇总数据失败', error);
      Taro.showToast({ title: '获取数据失败', icon: 'none' });
    } finally {
      setLoading(false);
    }
  };

  // 初始化加载本周数据
  useEffect(() => {
    fetchSummaryData('week');
  }, []);

  // Tab切换时重新加载数据
  const handleTabChange = (value: string) => {
    if (value === 'custom') {
      // 自定义区间时，需要用户先选择日期范围
      return;
    }

    fetchSummaryData(value as 'week' | 'month');
  };

  // 选择日期范围（使用 Taro 的日期选择器）
  const handleSelectDateRange = async () => {
    try {
      // 选择开始日期
      const startDateRes = await (Taro.showModal as any)({
        title: '选择开始日期',
        content: '请输入开始日期（格式：YYYY-MM-DD）',
        editable: true,
        placeholderText: '例如：2024-01-01',
      });

      if (!startDateRes.confirm) return;

      const startDate = startDateRes.content || '';
      if (!startDate.match(/^\d{4}-\d{2}-\d{2}$/)) {
        Taro.showToast({ title: '日期格式不正确', icon: 'none' });
        return;
      }

      // 选择结束日期
      const endDateRes = await (Taro.showModal as any)({
        title: '选择结束日期',
        content: '请输入结束日期（格式：YYYY-MM-DD）',
        editable: true,
        placeholderText: '例如：2024-01-31',
      });

      if (!endDateRes.confirm) return;

      const endDate = endDateRes.content || '';
      if (!endDate.match(/^\d{4}-\d{2}-\d{2}$/)) {
        Taro.showToast({ title: '日期格式不正确', icon: 'none' });
        return;
      }

      setCustomRange({ startDate, endDate });
      fetchSummaryData('custom', { startDate, endDate });
    } catch (error) {
      console.error('选择日期失败', error);
    }
  };

  // 格式化金额显示
  const formatAmount = (amount: number) => {
    return `¥${amount.toFixed(2)}`;
  };

  return (
    <View className="min-h-full bg-gray-100 p-4">
      {/* Header */}
      <Card className="mb-4">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2">
            <Text className="block text-lg font-semibold">📊 收款统计</Text>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {/* Tabs切换 */}
          <Tabs defaultValue="week" onValueChange={handleTabChange}>
            <TabsList className="w-full">
              <TabsTrigger value="week" className="flex-1">
                <Text className="block text-sm">本周</Text>
              </TabsTrigger>
              <TabsTrigger value="month" className="flex-1">
                <Text className="block text-sm">本月</Text>
              </TabsTrigger>
              <TabsTrigger value="custom" className="flex-1">
                <Text className="block text-sm">自定义</Text>
              </TabsTrigger>
            </TabsList>

            {/* 本周内容 */}
            <TabsContent value="week">
              {loading ? (
                <View className="py-8 text-center">
                  <Text className="block text-gray-500">加载中...</Text>
                </View>
              ) : (
                <View>
                  {summaryData && (
                    <>
                      {/* 收款码列表 */}
                      <View className="space-y-2">
                        {[
                          { code: '收款码A', data: summaryData.收款码A },
                          { code: '收款码B', data: summaryData.收款码B },
                          { code: '收款码C', data: summaryData.收款码C },
                          { code: '收款码D', data: summaryData.收款码D },
                        ].map((item) => (
                          <Card key={item.code} className="bg-white">
                            <CardContent className="py-3">
                              <View className="flex items-center justify-between">
                                <Badge className="bg-blue-100 text-blue-600">{item.code}</Badge>
                                <View className="text-right">
                                  <Text className="block text-lg font-bold text-blue-500">
                                    {formatAmount(item.data.amount)}
                                  </Text>
                                  <Text className="block text-xs text-gray-500">
                                    {item.data.count}笔
                                  </Text>
                                </View>
                              </View>
                            </CardContent>
                          </Card>
                        ))}
                      </View>

                      {/* 分割线 */}
                      <View className="h-px bg-gray-200 my-4" />

                      {/* 总计 */}
                      <Card className="bg-blue-50">
                        <CardContent className="py-3">
                          <View className="flex items-center justify-between">
                            <Text className="block text-sm font-medium text-gray-700">区间总计</Text>
                            <View className="text-right">
                              <Text className="block text-xl font-bold text-blue-500">
                                {formatAmount(summaryData.total.amount)}
                              </Text>
                              <Text className="block text-sm text-gray-600">
                                共 {summaryData.total.count}笔
                              </Text>
                            </View>
                          </View>
                        </CardContent>
                      </Card>
                    </>
                  )}
                </View>
              )}
            </TabsContent>

            {/* 本月内容 */}
            <TabsContent value="month">
              {loading ? (
                <View className="py-8 text-center">
                  <Text className="block text-gray-500">加载中...</Text>
                </View>
              ) : (
                <View>
                  {/* 内容与本周相同 */}
                  {summaryData && (
                    <>
                      <View className="space-y-2">
                        {[
                          { code: '收款码A', data: summaryData.收款码A },
                          { code: '收款码B', data: summaryData.收款码B },
                          { code: '收款码C', data: summaryData.收款码C },
                          { code: '收款码D', data: summaryData.收款码D },
                        ].map((item) => (
                          <Card key={item.code} className="bg-white">
                            <CardContent className="py-3">
                              <View className="flex items-center justify-between">
                                <Badge className="bg-blue-100 text-blue-600">{item.code}</Badge>
                                <View className="text-right">
                                  <Text className="block text-lg font-bold text-blue-500">
                                    {formatAmount(item.data.amount)}
                                  </Text>
                                  <Text className="block text-xs text-gray-500">
                                    {item.data.count}笔
                                  </Text>
                                </View>
                              </View>
                            </CardContent>
                          </Card>
                        ))}
                      </View>

                      <View className="h-px bg-gray-200 my-4" />

                      <Card className="bg-blue-50">
                        <CardContent className="py-3">
                          <View className="flex items-center justify-between">
                            <Text className="block text-sm font-medium text-gray-700">区间总计</Text>
                            <View className="text-right">
                              <Text className="block text-xl font-bold text-blue-500">
                                {formatAmount(summaryData.total.amount)}
                              </Text>
                              <Text className="block text-sm text-gray-600">
                                共 {summaryData.total.count}笔
                              </Text>
                            </View>
                          </View>
                        </CardContent>
                      </Card>
                    </>
                  )}
                </View>
              )}
            </TabsContent>

            {/* 自定义内容 */}
            <TabsContent value="custom">
              <View className="py-4">
                <Button
                  onClick={handleSelectDateRange}
                  className="w-full flex items-center justify-center gap-2"
                >
                  <CalendarDays size={18} color="#ffffff" />
                  <Text className="text-white">选择日期区间</Text>
                </Button>

                {customRange.startDate && customRange.endDate && (
                  <View className="mt-4 mb-4">
                    <Text className="block text-sm text-gray-600 text-center">
                      {customRange.startDate} 至 {customRange.endDate}
                    </Text>
                  </View>
                )}

                {loading ? (
                  <View className="py-8 text-center">
                    <Text className="block text-gray-500">加载中...</Text>
                  </View>
                ) : (
                  <View className="mt-4">
                    {summaryData && (
                      <>
                        <View className="space-y-2">
                          {[
                            { code: '收款码A', data: summaryData.收款码A },
                            { code: '收款码B', data: summaryData.收款码B },
                            { code: '收款码C', data: summaryData.收款码C },
                            { code: '收款码D', data: summaryData.收款码D },
                          ].map((item) => (
                            <Card key={item.code} className="bg-white">
                              <CardContent className="py-3">
                                <View className="flex items-center justify-between">
                                  <Badge className="bg-blue-100 text-blue-600">{item.code}</Badge>
                                  <View className="text-right">
                                    <Text className="block text-lg font-bold text-blue-500">
                                      {formatAmount(item.data.amount)}
                                    </Text>
                                    <Text className="block text-xs text-gray-500">
                                      {item.data.count}笔
                                    </Text>
                                  </View>
                                </View>
                              </CardContent>
                            </Card>
                          ))}
                        </View>

                        <View className="h-px bg-gray-200 my-4" />

                        <Card className="bg-blue-50">
                          <CardContent className="py-3">
                            <View className="flex items-center justify-between">
                              <Text className="block text-sm font-medium text-gray-700">区间总计</Text>
                              <View className="text-right">
                                <Text className="block text-xl font-bold text-blue-500">
                                  {formatAmount(summaryData.total.amount)}
                                </Text>
                                <Text className="block text-sm text-gray-600">
                                  共 {summaryData.total.count}笔
                                </Text>
                              </View>
                            </View>
                          </CardContent>
                        </Card>
                      </>
                    )}
                  </View>
                )}
              </View>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </View>
  );
};

export default StatsPage;