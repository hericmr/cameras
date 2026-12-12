import React, { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FullScreenImage } from '../components';
import cameras from '../assets/cameras_detailed.json';

function CameraPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [currentCamera, setCurrentCamera] = useState(null);
    const [currentCameraIndex, setCurrentCameraIndex] = useState(-1);
    const [isLoading, setIsLoading] = useState(true);

    const camerasList = useMemo(() => Object.values(cameras), []);

    useEffect(() => {
        // Busca a câmera por ID ou camera_number
        const camera = camerasList.find(c => 
            c.id === id || c.camera_number === id || c.camera_number === `CAM${id}` || c.id === id.toString()
        );

        if (camera) {
            const index = camerasList.findIndex(c => c.id === camera.id);
            setCurrentCamera(camera);
            setCurrentCameraIndex(index);
            setIsLoading(false);
        } else {
            setIsLoading(false);
            // Redireciona para home se não encontrar
            setTimeout(() => navigate('/'), 2000);
        }
    }, [id, camerasList, navigate]);

    const handlePreviousCamera = () => {
        if (currentCameraIndex > 0) {
            const newIndex = currentCameraIndex - 1;
            const camera = camerasList[newIndex];
            setCurrentCamera(camera);
            setCurrentCameraIndex(newIndex);
            // Usa replace: false para permitir navegação com botão voltar
            navigate(`/camera/${camera.id}`, { replace: false });
        }
    };

    const handleNextCamera = () => {
        if (currentCameraIndex < camerasList.length - 1) {
            const newIndex = currentCameraIndex + 1;
            const camera = camerasList[newIndex];
            setCurrentCamera(camera);
            setCurrentCameraIndex(newIndex);
            // Usa replace: false para permitir navegação com botão voltar
            navigate(`/camera/${camera.id}`, { replace: false });
        }
    };

    const closeFullScreen = () => {
        navigate('/');
    };

    if (isLoading || !currentCamera) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-black text-white text-center">
                {isLoading ? (
                    <div>
                        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-white mx-auto mb-4"></div>
                        <p>Carregando câmera...</p>
                    </div>
                ) : (
                    <div>
                        <p className="text-xl mb-4">Câmera não encontrada</p>
                        <p className="text-gray-400">Redirecionando para a página inicial...</p>
                    </div>
                )}
            </div>
        );
    }

    return (
        <FullScreenImage
            imageUrl={currentCamera.url}
            title={currentCamera.neighborhood || currentCamera.street || currentCamera.camera_number || "Câmera"}
            close={closeFullScreen}
            onPreviousCamera={handlePreviousCamera}
            onNextCamera={handleNextCamera}
            hasPrevious={currentCameraIndex > 0}
            hasNext={currentCameraIndex < camerasList.length - 1}
            cameraData={currentCamera}
            cameraId={currentCamera.id.toString()}
        />
    );
}

export default CameraPage;
