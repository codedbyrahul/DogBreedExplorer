import { Breed } from '../types/breed';

export type RootStackParamList = {
  BreedExplorer: undefined;
  BreedDetails: { breed: Breed; groupName: string; dark: boolean };
};
