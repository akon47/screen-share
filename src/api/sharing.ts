import { sharingV1 } from './index';
import {
  ChannelUserDto,
  CreateMessageRequestDto,
  CreateSharingChannelRequestDto,
  CreateSharingChannelResponseDto,
  JoinSharingChannelRequestDto, JoinSharingChannelResponseDto, PublicChannelDto, SimpleMessageDto, TurnCredentialsDto,
} from '@/api/models/sharing.dtos';
import { CollectionDto, SliceDto } from '@/api/models/common.dtos';

// Create New Sharing Channel
function createSharingChannel(createSharingChannelRequestDto: CreateSharingChannelRequestDto) {
  return sharingV1.postRequest<CreateSharingChannelResponseDto>('/channels', null, createSharingChannelRequestDto);
}

// Get Public Sharing Channels
function getPublicChannels() {
  return sharingV1.getRequest<CollectionDto<PublicChannelDto>>('/channels/public');
}

// Get short-lived STUN/TURN ICE servers
function getTurnCredentials(authorizationToken: string) {
  return sharingV1.getRequest<TurnCredentialsDto>('/turn-credentials', null, {
    Authorization: authorizationToken,
  });
}

// Join Sharing Channel
function joinSharingChannel(channelId: String, joinSharingChannelRequestDto: JoinSharingChannelRequestDto) {
  return sharingV1.postRequest<JoinSharingChannelResponseDto>(`/channels/${channelId}/join`, {
    channelId: channelId,
  }, joinSharingChannelRequestDto);
}

// Get Channel Messages
function getChannelMessages(authorizationToken: string, channelId: string, size: number, cursorId: string | null = null) {
  return sharingV1.getRequest<SliceDto<SimpleMessageDto>>(`/channels/${channelId}/messages`, {
    cursorId: cursorId,
    size: size,
  }, {
    Authorization: authorizationToken,
  });
}

// Write Message
function createMessage(authorizationToken: string, channelId: string, message: string) {
  return sharingV1.postRequest<SimpleMessageDto>(`/channels/${channelId}/messages`, null, {
    message: message,
  } as CreateMessageRequestDto, {
    Authorization: authorizationToken,
  });
}

// Get Channel Users
function getChannelUsers(authorizationToken: string, channelId: string) {
  return sharingV1.getRequest<CollectionDto<ChannelUserDto>>(`/channels/${channelId}/users`, null, {
    Authorization: authorizationToken,
  });
}

// Update current user's nickname
function updateNickname(authorizationToken: string, channelId: string, nickname: string) {
  return sharingV1.putRequest<ChannelUserDto>(`/channels/${channelId}/users/nickname`, null, {
    nickname: nickname,
  }, {
    Authorization: authorizationToken,
  });
}

export {
  createSharingChannel,
  getPublicChannels,
  getTurnCredentials,
  joinSharingChannel,
  createMessage,
  getChannelMessages,
  getChannelUsers,
  updateNickname,
};