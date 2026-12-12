import { cameraFrameUrl } from '../../../utils/cameraFrameUrl';
import cameras from '../../../assets/cameras_detailed.json';
import { Camera } from '../types';

export const cameraService = {
    getAllCameras: (): Camera[] => {
        return Object.values(cameras);
    },

    updateCameraUrl: (url: string): string => {
        return cameraFrameUrl(url);
    },

    downloadCameraImage: async (imageUrl: string): Promise<void> => {
        try {
            const response = await fetch(imageUrl);
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `camera-${Date.now()}.jpg`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
        } catch (err) {
            throw new Error('Erro ao baixar a imagem');
        }
    }
}; 