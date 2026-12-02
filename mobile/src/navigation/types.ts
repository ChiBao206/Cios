import type { Product } from '../types';

export type RootTabParamList = {
  HomeTab: undefined;
  ProjectsTab: undefined;
  CartTab: undefined;
  ProfileTab: undefined;
};

export type RootStackParamList = {
  MainTabs: { screen?: keyof RootTabParamList } | undefined;
  ProductDetail: { product: Product };
  Login: undefined;
  Register: undefined;
};
