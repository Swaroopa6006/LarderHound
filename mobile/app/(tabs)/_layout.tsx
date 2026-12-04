import { Tabs } from 'expo-router';
import { Home, Scale, ShoppingBag, User as UserIcon, Utensils } from 'lucide-react-native';
import { usePlan } from '../../src/context/PlanContext';
import { colors } from '../../src/theme/colors';

export default function TabsLayout() {
  const { boxItems } = usePlan();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.inkMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.surfaceBorder,
        },
        headerStyle: {
          backgroundColor: colors.background,
        },
        headerTitleStyle: {
          fontWeight: '700',
          color: colors.ink,
        },
        headerShadowVisible: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Larder & Hound',
          tabBarLabel: 'Home',
          tabBarIcon: ({ color, size }) => <Home size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="recipes"
        options={{
          title: 'Small-Batch Menu',
          tabBarLabel: 'Recipes',
          tabBarIcon: ({ color, size }) => <Utensils size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="builder"
        options={{
          title: 'Portion Builder',
          tabBarLabel: 'Builder',
          tabBarIcon: ({ color, size }) => <Scale size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="box"
        options={{
          title: 'Meal Box',
          tabBarLabel: 'Box',
          tabBarBadge: boxItems.length > 0 ? boxItems.length : undefined,
          tabBarIcon: ({ color, size }) => <ShoppingBag size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="portal"
        options={{
          title: 'Member Portal',
          tabBarLabel: 'Account',
          tabBarIcon: ({ color, size }) => <UserIcon size={size} color={color} />,
        }}
      />
    </Tabs>
  );
}
