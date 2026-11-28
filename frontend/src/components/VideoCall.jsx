import {
  CallControls,
  PaginatedGridLayout,
  SpeakerLayout,
  StreamCall,
  StreamTheme,
  StreamVideo,
  useCallStateHooks,
} from "@stream-io/video-react-sdk";

// Speaker view for 1-on-1, grid view once more than two people are in the call.
const CallLayout = ({ onLeave }) => {
  const { useParticipantCount } = useCallStateHooks();
  const participantCount = useParticipantCount();

  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 min-h-0">
        {participantCount > 2 ? <PaginatedGridLayout /> : <SpeakerLayout participantsBarPosition="bottom" />}
      </div>
      <div className="flex items-center justify-center gap-4 py-3">
        <CallControls onLeave={onLeave} />
        <span className="text-sm opacity-70">
          {participantCount} in call
        </span>
      </div>
    </div>
  );
};

// Renders a joined Stream call. Screen sharing and recording come from the default CallControls.
const VideoCall = ({ client, call, onLeave }) => (
  <StreamVideo client={client}>
    <StreamCall call={call}>
      <StreamTheme className="h-full">
        <CallLayout onLeave={onLeave} />
      </StreamTheme>
    </StreamCall>
  </StreamVideo>
);

export default VideoCall;
