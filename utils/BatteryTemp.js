import { NativeModules, Platform } from "react-native";

const { BatteryTemp } = NativeModules;

export const getBatteryTemperature = async () => {
  if (Platform.OS !== "android") return null;
  if (!BatteryTemp) {
    console.warn("BatteryTemp native module not found!");
    return null;
  }
  try {
    const temp = await BatteryTemp.getTemperature();
    console.log("Temperature fetched:", temp);
    return temp;
  } catch (e) {
    console.warn("BatteryTemp error:", e);
    return null;
  }
};
