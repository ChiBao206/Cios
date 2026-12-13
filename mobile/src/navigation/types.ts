import type { Product } from '../types';

export type RootTabParamList = {
  HomeTab: undefined;
  ProjectsTab: undefined;
  ContactTab: undefined;
  CartTab: undefined;
  ProfileTab: undefined;
  SettingsTab: undefined;
};

export type RootStackParamList = {
  MainTabs: { screen?: keyof RootTabParamList } | undefined;
  ProductDetail: { product: Product };
  Notifications: undefined;
  Settings: undefined;
  Admin: undefined;
  Chat: { initialProduct?: Product } | undefined;
  Login: undefined;
  Register: undefined;
};
