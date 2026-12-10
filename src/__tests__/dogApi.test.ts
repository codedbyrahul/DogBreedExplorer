import {
  fetchBreedDataset,
  readBreedDataset,
  saveBreedDataset,
} from '../services/dogApi';
import { Breed, BreedDataset } from '../types/breed';
import AsyncStorage from '@react-native-async-storage/async-storage';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: { getItem: jest.fn(), setItem: jest.fn() },
}));

const apiBreed = (id: string) => ({ id, type: 'breed' } as unknown as Breed);
const jsonResponse = (payload: unknown) =>
  ({
    ok: true,
    json: async () => payload,
  } as Response);

describe('dog API data service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('loads every page and the breed groups into one dataset', async () => {
    const fetchMock = jest
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async input => {
        const url = String(input);
        if (url.includes('/groups')) {
          return jsonResponse({
            data: [{ id: 'group-1', attributes: { name: 'Herding' } }],
          });
        }
        if (url.includes('page[number]=1')) {
          return jsonResponse({
            data: [apiBreed('breed-1')],
            meta: { pagination: { last: 2 } },
          });
        }
        return jsonResponse({ data: [apiBreed('breed-2')] });
      });

    const result = await fetchBreedDataset();
    const dataset = result.dataset;

    expect(dataset.breeds.map(breed => breed.id)).toEqual([
      'breed-1',
      'breed-2',
    ]);
    expect(dataset.groups[0].attributes.name).toBe('Herding');
    expect(dataset.syncedAt).toEqual(expect.any(Number));
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(result.failedPages).toEqual([]);
    expect(result.groupsFailed).toBe(false);
  });

  it('reads and writes the offline dataset cache', async () => {
    const dataset: BreedDataset = { breeds: [], groups: [], syncedAt: 123 };
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(
      JSON.stringify(dataset),
    );

    await saveBreedDataset(dataset);
    const cached = await readBreedDataset();

    expect(AsyncStorage.setItem).toHaveBeenCalledWith('tripare.breeds.v1', JSON.stringify({
      breedsById: {},
      groupsById: {},
      syncedAt: 123,
    }));
    expect(cached).toEqual(dataset);
  });
});
