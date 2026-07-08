import { View, Text } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Network } from '@/network';
import { Trash2, Eye, Calendar, ListFilter, ChevronLeft, ChevronRight } from 'lucide-react-taro';

interface PaymentRecord {
  id: string;
  收款码: string;
  日期: string;
  金额: number;
  商户单号?: string;
  imageUrl: string;
  createdAt: string;
}

interface GroupedRecords {
  [date: string]: {
    [qrcode: string]: PaymentRecord[];
  };
}

export default function RecordsPage() {
  const [allRecords, setAllRecords] = useState<PaymentRecord[]>([]);
  const [groupedRecords, setGroupedRecords] = useState<GroupedRecords>({});
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedQrcode, setSelectedQrcode] = useState<string>('全部');

  // 收款码列表
  const qrcodeOptions = ['全部', '收款码A', '收款码B', '收款码C', '收款码D'];

  useEffect(() => {
    fetchAllRecords();
  }, []);

  // 获取所有记录
  const fetchAllRecords = async () => {
    try {
      setLoading(true);
      const res = await Network.request({
        url: '/api/payment/all-records',
        method: 'GET',
      });

      console.log('所有记录:', res.data);

      if (res.data && res.data.data) {
        const records = res.data.data;
        setAllRecords(records);
        groupRecords(records);
      }
    } catch (error) {
      console.error('获取记录失败', error);
      Taro.showToast({ title: '获取记录失败', icon: 'none' });
    } finally {
      setLoading(false);
    }
  };

  // 按日期和收款码分组
  const groupRecords = (records: PaymentRecord[]) => {
    const grouped: GroupedRecords = {};

    records.forEach((record) => {
      const date = record.日期;
      const qrcode = record.收款码;

      if (!grouped[date]) {
        grouped[date] = {};
      }

      if (!grouped[date][qrcode]) {
        grouped[date][qrcode] = [];
      }

      grouped[date][qrcode].push(record);
    });

    // 按日期降序排序
    const sortedDates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));
    const sortedGrouped: GroupedRecords = {};
    sortedDates.forEach((date) => {
      sortedGrouped[date] = grouped[date];
    });

    setGroupedRecords(sortedGrouped);

    // 默认选择最新日期
    if (sortedDates.length > 0 && !selectedDate) {
      setSelectedDate(sortedDates[0]);
    }
  };

  // 删除记录
  const handleDeleteRecord = async (id: string) => {
    try {
      const res = await Taro.showModal({
        title: '确认删除',
        content: '确定要删除这条记录吗？删除后不可恢复。',
      });

      if (res.confirm) {
        await Network.request({
          url: `/api/payment/record/${id}`,
          method: 'DELETE',
        });

        Taro.showToast({ title: '删除成功', icon: 'success' });
        
        // 刷新记录
        fetchAllRecords();
      }
    } catch (error) {
      console.error('删除失败', error);
      Taro.showToast({ title: '删除失败', icon: 'none' });
    }
  };

  // 查看图片
  const handleViewImage = async (id: string) => {
    try {
      const res = await Network.request({
        url: `/api/payment/record/${id}`,
        method: 'GET',
      });

      if (res.data && res.data.data && res.data.data.imageUrl) {
        await Taro.previewImage({
          urls: [res.data.data.imageUrl],
          current: res.data.data.imageUrl,
        });
      }
    } catch (error) {
      console.error('获取图片失败', error);
      Taro.showToast({ title: '获取图片失败', icon: 'none' });
    }
  };

  // 切换日期
  const handlePrevDate = () => {
    const dates = Object.keys(groupedRecords);
    const currentIndex = dates.indexOf(selectedDate);
    if (currentIndex < dates.length - 1) {
      setSelectedDate(dates[currentIndex + 1]);
    }
  };

  const handleNextDate = () => {
    const dates = Object.keys(groupedRecords);
    const currentIndex = dates.indexOf(selectedDate);
    if (currentIndex > 0) {
      setSelectedDate(dates[currentIndex - 1]);
    }
  };

  // 筛选记录
  const getFilteredRecords = () => {
    if (!selectedDate || !groupedRecords[selectedDate]) {
      return {};
    }

    const dateRecords = groupedRecords[selectedDate];

    if (selectedQrcode === '全部') {
      return dateRecords;
    }

    return {
      [selectedQrcode]: dateRecords[selectedQrcode] || [],
    };
  };

  // 计算筛选后的总金额
  const calculateTotal = () => {
    const filtered = getFilteredRecords();
    let total = 0;
    let count = 0;

    Object.values(filtered).forEach((records) => {
      records.forEach((record) => {
        total += record.金额;
        count++;
      });
    });

    return { total, count };
  };

  if (loading) {
    return (
      <View className="flex flex-col h-full p-4">
        <View className="flex items-center justify-center h-64">
          <Text className="block text-gray-500">加载中...</Text>
        </View>
      </View>
    );
  }

  if (allRecords.length === 0) {
    return (
      <View className="flex flex-col h-full p-4">
        <View className="flex items-center justify-center h-64">
          <View className="text-center">
            <Text className="block text-gray-500 text-lg mb-2">暂无记录</Text>
            <Text className="block text-gray-400 text-sm">
              请先在首页上传收款图片
            </Text>
          </View>
        </View>
      </View>
    );
  }

  const dates = Object.keys(groupedRecords);
  const currentIndex = dates.indexOf(selectedDate);
  const filteredRecords = getFilteredRecords();
  const summary = calculateTotal();

  return (
    <View className="flex flex-col h-full p-4">
      {/* 日期选择器 */}
      <Card className="mb-4">
        <CardContent className="p-4">
          <View className="flex flex-row items-center justify-between">
            <Button
              variant="ghost"
              size="sm"
              onClick={handlePrevDate}
              disabled={currentIndex >= dates.length - 1}
            >
              <ChevronLeft size={20} color="#1890ff" />
            </Button>

            <View className="flex flex-col items-center">
              <Calendar size={20} color="#1890ff" className="mb-1" />
              <Text className="block text-lg font-semibold text-blue-600">
                {selectedDate || '请选择日期'}
              </Text>
              <Text className="block text-xs text-gray-500 mt-1">
                第 {currentIndex + 1} 天，共 {dates.length} 天有记录
              </Text>
            </View>

            <Button
              variant="ghost"
              size="sm"
              onClick={handleNextDate}
              disabled={currentIndex <= 0}
            >
              <ChevronRight size={20} color="#1890ff" />
            </Button>
          </View>
        </CardContent>
      </Card>

      {/* 收款码筛选 */}
      <Card className="mb-4">
        <CardContent className="p-4">
          <View className="flex flex-row items-center gap-2">
            <ListFilter size={16} color="#666" />
            <Text className="block text-sm text-gray-600">收款码筛选：</Text>
          </View>
          <View className="flex flex-row gap-2 mt-3">
            {qrcodeOptions.map((option) => (
              <Button
                key={option}
                variant={selectedQrcode === option ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedQrcode(option)}
                className={selectedQrcode === option ? 'bg-blue-500' : ''}
              >
                <Text
                  className={
                    selectedQrcode === option
                      ? 'text-white'
                      : 'text-gray-600'
                  }
                >
                  {option}
                </Text>
              </Button>
            ))}
          </View>
        </CardContent>
      </Card>

      {/* 当日汇总 */}
      <Card className="mb-4">
        <CardHeader>
          <CardTitle>
            <Text className="block">当日汇总</Text>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <View className="flex flex-row justify-between items-center mb-2">
            <Text className="block text-sm text-gray-600">筛选总金额</Text>
            <Text className="block text-xl font-bold text-blue-600">
              ¥{summary.total.toFixed(2)}
            </Text>
          </View>
          <View className="flex flex-row justify-between items-center">
            <Text className="block text-sm text-gray-600">筛选总笔数</Text>
            <Text className="block text-sm font-semibold text-gray-700">
              {summary.count} 笔
            </Text>
          </View>
        </CardContent>
      </Card>

      {/* 记录列表 */}
      <Card>
        <CardHeader>
          <CardTitle>
            <Text className="block">收款记录</Text>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          {Object.entries(filteredRecords).map(([qrcode, records]) => (
            <View key={qrcode} className="mb-4">
              <View className="flex flex-row items-center gap-2 mb-2">
                <View
                  className="px-2 py-1 rounded-full bg-blue-100"
                  style={{ backgroundColor: '#e3f2fd' }}
                >
                  <Text className="block text-sm font-semibold text-blue-600">
                    {qrcode}
                  </Text>
                </View>
                <Text className="block text-xs text-gray-500">
                  {records.length} 笔
                </Text>
              </View>

              {records.map((record) => (
                <View
                  key={record.id}
                  className="flex flex-row justify-between items-center py-3 border-b border-gray-100 last:border-0"
                >
                  <View className="flex flex-col">
                    <Text className="block text-sm font-medium text-gray-700">
                      ¥{record.金额.toFixed(2)}
                    </Text>
                    {record.商户单号 && (
                      <Text className="block text-xs text-gray-500 mt-1">
                        单号: {record.商户单号}
                      </Text>
                    )}
                    <Text className="block text-xs text-gray-400 mt-1">
                      {new Date(record.createdAt).toLocaleTimeString()}
                    </Text>
                  </View>

                  <View className="flex flex-row gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleViewImage(record.id)}
                    >
                      <Eye size={18} color="#1890ff" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteRecord(record.id)}
                    >
                      <Trash2 size={18} color="#ef4444" />
                    </Button>
                  </View>
                </View>
              ))}
            </View>
          ))}
        </CardContent>
      </Card>
    </View>
  );
}