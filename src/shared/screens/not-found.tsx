import { goBack } from "@navigation/navigation-service";
import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export const NotFound = () => {
  return (
    <View className="flex-1 bg-slate-50 dark:bg-slate-950">
      <SafeAreaView
        style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 24 }}
      >
        <Text className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Không tìm thấy màn hình
        </Text>
        <Text className="mt-2 text-center text-sm text-slate-600 dark:text-slate-400">
          Đường dẫn bạn truy cập không tồn tại hoặc đã thay đổi.
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={goBack}
          className="mt-6 h-11 items-center justify-center rounded-2xl bg-blue-600 px-6 active:bg-blue-700"
        >
          <Text className="text-sm font-semibold text-white">Quay lại</Text>
        </Pressable>
      </SafeAreaView>
    </View>
  );
};
