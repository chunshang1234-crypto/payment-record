import { View, Text, Image } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Network } from '@/network';
import { Upload, CircleCheck, Plus, Trash2 } from 'lucide-react-taro';

interface ImageItem {
  tempFilePath: string;
  selected: boolean;
}

interface TodaySummary {
  收款码A: number;
  收款码B: number;
  收款码C: number;
  收款码D: number;
  total: number;
  count: number;
}

const IndexPage = () => {
  const [images, setImages] = useState<ImageItem[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [todaySummary, setTodaySummary] = useState<TodaySummary>({
    收款码A: 0,
    收款码B: 0,
    收款码C: 0,
    收款码D: 0,
    total: 0,
    count: 0,
  });

  // 选择图片
  const handleChooseImage = async () => {
    try {
      const res = await Taro.chooseImage({
        count: 10, // 最多选择10张
        sizeType: ['compressed'], // 压缩图
        sourceType: ['album', 'camera'], // 从相册或相机选择
      });

      // 将新选择的图片添加到列表中，默认全部选中
      const newImages: ImageItem[] = res.tempFilePaths.map((path) => ({
        tempFilePath: path,
        selected: true,
      }));

      setImages([...images, ...newImages]);
    } catch (error) {
      console.error('选择图片失败', error);
      Taro.showToast({ title: '选择图片失败', icon: 'none' });
    }
  };

  // 勾选/取消勾选图片
  const handleToggleSelect = (index: number) => {
    const newImages = [...images];
    newImages[index].selected = !newImages[index].selected;
    setImages(newImages);
  };

  // 删除图片
  const handleDeleteImage = (index: number) => {
    const newImages = images.filter((_, i) => i !== index);
    setImages(newImages);
  };

  // 批量上传并识别
  const handleBatchUpload = async () => {
    const selectedImages = images.filter((img) => img.selected);

    if (selectedImages.length === 0) {
      Taro.showToast({ title: '请先选择要上传的图片', icon: 'none' });
      return;
    }

    setIsUploading(true);

    try {
      // 逐个上传图片
      const uploadResults: any[] = [];
      for (const img of selectedImages) {
        const res = await Network.uploadFile({
          url: '/api/payment/upload',
          filePath: img.tempFilePath,
          name: 'file',
        });

        console.log('上传结果:', res.data);
        uploadResults.push(res.data);
      }

      // 清空已上传的图片
      setImages(images.filter((img) => !img.selected));

      // 刷新今日汇总
      await fetchTodaySummary();

      Taro.showToast({ title: '上传成功', icon: 'success' });
    } catch (error) {
      console.error('上传失败', error);
      Taro.showToast({ title: '上传失败，请重试', icon: 'none' });
    } finally {
      setIsUploading(false);
    }
  };

  // 获取今日汇总
  const fetchTodaySummary = async () => {
    try {
      const res = await Network.request({
        url: '/api/payment/today-summary',
        method: 'GET',
      });

      console.log('今日汇总:', res.data);

      if (res.data && res.data.data) {
        setTodaySummary(res.data.data);
      }
    } catch (error) {
      console.error('获取今日汇总失败', error);
    }
  };

  // 跳转到统计页
  const handleNavigateToStats = () => {
    Taro.navigateTo({ url: '/pages/stats/index' });
  };

  // 计算选中的图片数量
  const selectedCount = images.filter((img) => img.selected).length;

  return (
    <View className="min-h-full bg-gray-100 p-4">
      {/* 批量上传区块 */}
      <Card className="mb-4">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2">
            <Upload size={20} color="#1890ff" />
            <Text className="block text-lg font-semibold">批量上传收款图片</Text>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {/* 图片网格 */}
          <View className="grid grid-cols-5 gap-2 mb-3">
            {images.map((img, index) => (
              <View
                key={index}
                className="relative aspect-square bg-gray-50 rounded-lg overflow-hidden border border-gray-200"
                onClick={() => handleToggleSelect(index)}
              >
                <Image
                  src={img.tempFilePath}
                  mode="aspectFill"
                  className="w-full h-full"
                />
                {/* 勾选标记 */}
                {img.selected && (
                  <View className="absolute top-0 right-0 bg-blue-500 rounded-bl-lg p-1">
                    <CircleCheck size={16} color="#ffffff" />
                  </View>
                )}
                {/* 删除按钮 */}
                <View
                  className="absolute bottom-0 right-0 bg-red-500 rounded-tl-lg p-1"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteImage(index);
                  }}
                >
                  <Trash2 size={16} color="#ffffff" />
                </View>
              </View>
            ))}
            {/* 添加按钮 */}
            <View
              className="aspect-square bg-gray-50 rounded-lg flex items-center justify-center border border-gray-200"
              onClick={handleChooseImage}
            >
              <Plus size={32} color="#8c8c8c" />
            </View>
          </View>

          {/* 状态提示 */}
          {images.length > 0 && (
            <View className="mb-3">
              <Text className="block text-sm text-gray-500">
                已选择 {selectedCount} 张图片（共 {images.length} 张）
              </Text>
            </View>
          )}

          {/* 上传按钮 */}
          <Button
            className="w-full bg-blue-500 text-white"
            disabled={isUploading || selectedCount === 0}
            onClick={handleBatchUpload}
          >
            <Text className="block text-base font-medium">
              {isUploading ? '正在识别并上传...' : '开始识别并上传'}
            </Text>
          </Button>
        </CardContent>
      </Card>

      {/* 今日汇总区块 */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2">
            <Text className="block text-lg font-semibold">📊 今日汇总</Text>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {/* 收款码列表 */}
          <View className="space-y-2 mb-3">
            <View className="flex items-center justify-between">
              <Badge className="bg-blue-100 text-blue-600">收款码A</Badge>
              <Text className="block text-base font-semibold text-blue-500">
                ¥{todaySummary.收款码A.toFixed(2)}
              </Text>
            </View>
            <View className="flex items-center justify-between">
              <Badge className="bg-blue-100 text-blue-600">收款码B</Badge>
              <Text className="block text-base font-semibold text-blue-500">
                ¥{todaySummary.收款码B.toFixed(2)}
              </Text>
            </View>
            <View className="flex items-center justify-between">
              <Badge className="bg-blue-100 text-blue-600">收款码C</Badge>
              <Text className="block text-base font-semibold text-blue-500">
                ¥{todaySummary.收款码C.toFixed(2)}
              </Text>
            </View>
            <View className="flex items-center justify-between">
              <Badge className="bg-blue-100 text-blue-600">收款码D</Badge>
              <Text className="block text-base font-semibold text-blue-500">
                ¥{todaySummary.收款码D.toFixed(2)}
              </Text>
            </View>
          </View>

          {/* 分割线 */}
          <View className="h-px bg-gray-200 my-3" />

          {/* 总计 */}
          <View className="flex items-center justify-between mb-3">
            <Text className="block text-sm text-gray-600">今日总计</Text>
            <Text className="block text-lg font-bold text-blue-500">
              ¥{todaySummary.total.toFixed(2)}（{todaySummary.count}笔）
            </Text>
          </View>

          {/* 查看统计按钮 */}
          <Button
            className="w-full bg-gray-200 text-gray-700"
            onClick={handleNavigateToStats}
          >
            <Text className="block text-base font-medium">查看详细统计</Text>
          </Button>
        </CardContent>
      </Card>
    </View>
  );
};

export default IndexPage;