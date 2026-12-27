import {
  ChannelUserDto,
  DrawPayloadDto,
  SimpleMessageDto,
} from '@/api/models/sharing.dtos';
import SockJS from 'sockjs-client';

export default class SignalingWebSocketClient {
  private socket: WebSocket;
  private readonly authorizationToken: string;

  constructor(authorizationToken: string) {
    this.authorizationToken = authorizationToken;
    this.socket = new SockJS(process.env.VUE_APP_WEBSOCKET_URI as string);
    this.socket.onopen = () => {
      this.joinChannel();
    };
    this.socket.onclose = (ev) => {
      if (this.onclose) {
        this.onclose(ev);
      }
    };
    this.socket.onmessage = async (ev) => {
      const payload = JSON.parse(ev.data);
      switch (payload.type) {
        case 'JOIN_USER':
          if (this.onuserjoined) {
            this.onuserjoined(payload.user);
          }
          break;
        case 'PART_USER':
          if (this.onuserparted) {
            this.onuserparted(payload.user, payload.reason === 'LEFT');
          }
          break;
        case 'USER_UPDATED':
          if (this.onuserupdated) {
            this.onuserupdated(payload.user);
          }
          break;
        case 'RELAY_SESSION_DESCRIPTION':
          if (this.onrelaysessiondescription) {
            this.onrelaysessiondescription(payload.userId, payload.sessionDescription);
          }
          break;
        case 'RELAY_ICE_CANDIDATE':
          if (this.onrelayicecandidate) {
            this.onrelayicecandidate(payload.userId, payload.iceCandidate);
          }
          break;
        case 'NEW_MESSAGE':
          if (this.onnewmessage) {
            this.onnewmessage(payload.message);
          }
          break;
        case 'CHANNEL_JOINED':
          if (this.onchanneljoined) {
            this.onchanneljoined(payload.user);
          }
          break;
        case 'REACTION':
          if (this.onreaction) {
            this.onreaction(payload.emoji, payload.userId);
          }
          break;
        case 'KICKED':
          if (this.onkicked) {
            this.onkicked();
          }
          break;
        case 'DRAW':
          if (this.ondraw) {
            this.ondraw(payload);
          }
          break;
        case 'CLEAR_DRAW':
          if (this.oncleardraw) {
            this.oncleardraw();
          }
          break;
      }
    };
  }

  private joinChannel() {
    this.send({ type: 'JOIN_CHANNEL' });
  }

  public relaySessionDescription(targetUserId: string, sessionDescription: RTCSessionDescriptionInit) {
    this.send({ type: 'RELAY_SESSION_DESCRIPTION', userId: targetUserId, sessionDescription });
  }

  public relayIceCandidate(targetUserId: string, candidate: RTCIceCandidate) {
    this.send({ type: 'RELAY_ICE_CANDIDATE', userId: targetUserId, iceCandidate: candidate });
  }

  public sendReaction(emoji: string) {
    this.send({ type: 'REACTION', emoji });
  }

  public sendDraw(stroke: { strokeId: string; mode: string; color: string; width: number; points: number[]; targetUserId?: string }) {
    this.send({
      type: 'DRAW',
      strokeId: stroke.strokeId,
      mode: stroke.mode,
      color: stroke.color,
      width: stroke.width,
      points: stroke.points,
      // When set, the server delivers only to this user (replay to a new joiner).
      targetUserId: stroke.targetUserId,
    });
  }

  public sendClearDraw() {
    this.send({ type: 'CLEAR_DRAW' });
  }

  public kickUser(targetUserId: string) {
    this.send({ type: 'KICK', userId: targetUserId });
  }

  // Leaving on purpose, as opposed to a connection that dropped and will be back.
  public partChannel() {
    this.send({ type: 'PART_CHANNEL' });
  }

  public close() {
    this.onclose = undefined;
    this.socket.close();
  }

  // Nothing is worth queueing while the socket is down: a rejoin starts over.
  private send(payload: { type: string; [key: string]: unknown }) {
    if (this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({ authorizationToken: this.authorizationToken, ...payload }));
    }
  }

  public onuserjoined: { (user: ChannelUserDto): void } | undefined;
  public onuserparted: { (user: ChannelUserDto, onPurpose: boolean): void } | undefined;
  public onuserupdated: { (user: ChannelUserDto): void } | undefined;
  public onrelaysessiondescription: { (userId: string, sessionDescription: RTCSessionDescriptionInit): void } | undefined;
  public onrelayicecandidate: { (userId: string, iceCandidate: RTCIceCandidateInit): void } | undefined;
  public onnewmessage: { (message: SimpleMessageDto): void } | undefined;
  public onreaction: { (emoji: string, userId: string): void } | undefined;
  public onkicked: { (): void } | undefined;
  public ondraw: { (payload: DrawPayloadDto): void } | undefined;
  public oncleardraw: { (): void } | undefined;

  public onchanneljoined: { (user: ChannelUserDto): void } | undefined;

  // The connection ended without close() having been called.
  public onclose: { (event: CloseEvent): void } | undefined;
}