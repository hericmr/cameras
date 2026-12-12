import { act, renderHook } from '@testing-library/react';
import { useCameraFrame } from './useCameraFrame';

test('espera URL e visibilidade e conserva o último quadro quando a imagem falha', () => {
    let hidden = true;
    const visibility = jest.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden);
    const images = [];
    const createImage = jest.spyOn(window, 'Image').mockImplementation(() => {
        const img = document.createElement('img');
        images.push(img);
        return img;
    });
    const { result, rerender, unmount } = renderHook(({ url }) => useCameraFrame(url), {
        initialProps: { url: '' },
    });
    try {
        act(() => result.current.refresh());
        expect(images).toHaveLength(0);
        rerender({ url: 'https://example.com/snap.jpg' });
        expect(images).toHaveLength(0);
        hidden = false;
        act(() => document.dispatchEvent(new Event('visibilitychange')));
        expect(images).toHaveLength(1);
        act(() => result.current.refresh());
        expect(images).toHaveLength(1);
        act(() => images[0].onload());
        act(() => result.current.refresh());
        act(() => images[1].onerror());
        expect(result.current.frame).toBe(images[0]);
    } finally {
        unmount();
        createImage.mockRestore();
        visibility.mockRestore();
    }
});
