export default typeof definePageConfig === 'function'
  ? definePageConfig({
      navigationBarTitleText: '收款记录助手',
      navigationBarBackgroundColor: '#ffffff',
      navigationBarTextStyle: 'black',
    })
  : {
      navigationBarTitleText: '收款记录助手',
      navigationBarBackgroundColor: '#ffffff',
      navigationBarTextStyle: 'black',
    };