import React, { useEffect, useRef, useState } from 'react';

const VideoWithDecodeFPS = () => {
  const videoRef = useRef(null);
  const [fps, setFps] = useState(0);

  useEffect(() => {
    let lastFrames = 0;
    let lastTime = performance.now();

    const interval = setInterval(() => {
      const video = videoRef.current;
      if (!video) return;

      let decodedFrames = 0;
      if (video.getVideoPlaybackQuality) {
        decodedFrames = video.getVideoPlaybackQuality().totalVideoFrames;
      } else if ('webkitDecodedFrameCount' in video) {
        decodedFrames = video.webkitDecodedFrameCount;
      }

      const now = performance.now();
      const deltaMs = now - lastTime;
      const deltaFrames = decodedFrames - lastFrames;
      const currentFps = deltaFrames / (deltaMs / 1000);

      setFps(Math.round(currentFps));
      lastFrames = decodedFrames;
      lastTime = now;
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <video
        ref={videoRef}
        src="https://remote-xicms-exm-svc.xs.ocean.com/uploads/v2/video/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/085FE5611946D932737D5D4671BB1358/Big_Buck_Bunny_1080_10s_1MB.mp4"
        autoPlay
        loop
        muted
        controls
        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
      />
      <div style={{
        position: 'fixed',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        backgroundColor: 'rgba(0,0,0,0.6)',
        color: 'white',
        padding: '8px 12px',
        borderRadius: '4px',
        fontSize: '18px',
        fontFamily: 'monospace'
      }}>
        Video Decode FPS: {fps}
      </div>
    </div>
  );
};

export default VideoWithDecodeFPS;