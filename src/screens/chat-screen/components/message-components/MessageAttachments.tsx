import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import Animated from 'react-native-reanimated';
import differenceInHours from 'date-fns/differenceInHours';

import { FileErrorIcon } from '@/svg-icons';
import { ImageMetadata, Message } from '@/types';
import { Icon } from '@/components-next';
import { ATTACHMENT_TYPES, ORIENTATION, TEXT_MAX_WIDTH } from '@/constants';
import { groupAttachmentsByType } from '@/utils/attachmentUtils';
import { messageAudioTranscript } from '@/utils/audioTranscript';
import { isContactOnlyMessage } from '../message-item/messageBubbleLayout';
import i18n from '@/i18n';

import { ImageBubbleContainer, ImageThumbnail } from './ImageBubble';
import { FileBubblePreview } from './FileBubble';
import { AudioBubble } from './AudioBubble';
import { VideoBubble, VideoThumbnail } from './VideoBubble';
import { LocationBubble } from './LocationBubble';
import { ContactBubble } from './ContactBubble';

type MessageAttachmentsProps = {
  item: Message;
  variant: string;
  orientation?: string;
  /** Email bubbles show fixed-size thumbnails, chat bubbles show full-width media. */
  mediaSize?: 'default' | 'thumbnail';
  flushMedia?: boolean;
};

const isInstagramStoryExpired = (messageTimestamp: number) => {
  const currentTime = new Date();
  const messageTime = new Date(messageTimestamp * 1000);

  return differenceInHours(currentTime, messageTime) > 24;
};

export const MessageAttachments = (props: MessageAttachmentsProps) => {
  const tailwind = useTailwind();
  const {
    item,
    variant,
    orientation = ORIENTATION.LEFT,
    mediaSize = 'default',
    flushMedia = false,
  } = props;
  const { attachments, private: isPrivate, contentAttributes, createdAt } = item;

  if (!attachments || attachments.length === 0) {
    return null;
  }

  const isAnInstagramStory = contentAttributes?.imageType === ATTACHMENT_TYPES.STORY_MENTION;
  const imageWidth = flushMedia ? TEXT_MAX_WIDTH : TEXT_MAX_WIDTH - 24 - (isPrivate ? 13 : 0);
  const isThumbnail = mediaSize === 'thumbnail';
  // Rows stay stretched so percentage-width media resolves against the bubble; the
  // contents are aligned inside each row instead.
  const rowAlignment = orientation === ORIENTATION.RIGHT ? 'justify-end' : 'justify-start';
  const { media, recordings, files, locations, contacts } = groupAttachmentsByType(attachments);
  const contactOnly = isContactOnlyMessage(item);
  const transcript = recordings.length > 0 ? messageAudioTranscript(item) : null;

  // Thumbnails sit side by side and wrap; full-width media stacks.
  const mediaItemStyle = isThumbnail
    ? ''
    : `flex flex-row ${flushMedia ? '' : 'my-2 '}${rowAlignment}`;

  const renderMedia = (attachment: ImageMetadata, index: number) => {
    const key = `${attachment.fileType}-${attachment.id ?? index}`;

    if (attachment.fileType === ATTACHMENT_TYPES.IMAGE) {
      if (isAnInstagramStory && isInstagramStoryExpired(createdAt)) {
        return (
          <Animated.View
            key={key}
            style={tailwind.style(
              'flex flex-row items-center justify-center py-8 bg-slate-100 gap-1 rounded-lg',
            )}>
            <Icon icon={<FileErrorIcon fill={tailwind.color('text-gray-900')} />} />
            <Animated.Text
              style={tailwind.style('text-cxs font-inter-420-20 text-gray-900 mt-[1px]')}>
              {i18n.t('CONVERSATION.STORY_NOT_AVAILABLE')}
            </Animated.Text>
          </Animated.View>
        );
      }

      if (!attachment.dataUrl) {
        return null;
      }

      return (
        <Animated.View key={key} style={tailwind.style(mediaItemStyle)}>
          {isThumbnail ? (
            <ImageThumbnail imageSrc={attachment.dataUrl} />
          ) : (
            <ImageBubbleContainer imageSrc={attachment.dataUrl} maxWidth={imageWidth} />
          )}
        </Animated.View>
      );
    }

    if (!attachment.dataUrl) {
      return null;
    }

    return (
      <Animated.View key={key} style={tailwind.style('items-center', mediaItemStyle)}>
        {isThumbnail ? (
          <VideoThumbnail videoSrc={attachment.dataUrl} />
        ) : (
          <VideoBubble videoSrc={attachment.dataUrl} />
        )}
      </Animated.View>
    );
  };

  return (
    <Animated.View>
      {media.length > 0 ? (
        <Animated.View
          style={tailwind.style(
            isThumbnail ? `flex flex-row flex-wrap gap-1 my-2 ${rowAlignment}` : '',
          )}>
          {media.map(renderMedia)}
        </Animated.View>
      ) : null}

      {recordings.length > 0 ? (
        <Animated.View
          style={tailwind.style(rowAlignment === 'justify-end' ? 'items-end' : 'items-start')}>
          {recordings.map((attachment, index) => (
            <Animated.View
              key={`audio-${attachment.id ?? index}`}
              style={tailwind.style('w-full flex flex-row items-center', rowAlignment)}>
              <AudioBubble
                audioSrc={attachment.dataUrl}
                contentType={attachment.contentType}
                extension={attachment.extension}
                variant={variant}
              />
            </Animated.View>
          ))}
          {transcript ? (
            <Animated.Text
              style={tailwind.style(
                'mt-1 self-stretch rounded-lg bg-blackA-A4 px-2 py-1.5 text-xs italic leading-4 font-inter-normal-20 text-gray-950',
              )}>
              {transcript}
            </Animated.Text>
          ) : null}
        </Animated.View>
      ) : null}

      {files.map((attachment, index) => (
        <Animated.View
          key={`file-${attachment.id ?? index}`}
          style={tailwind.style(
            'flex flex-row items-center relative max-w-[300px] my-2',
            rowAlignment,
          )}>
          <FileBubblePreview
            fileSrc={attachment.dataUrl}
            fileName={attachment.fileName}
            fileSize={attachment.fileSize}
            isComposed
            variant={variant}
          />
        </Animated.View>
      ))}

      {contacts.map((attachment, index) => (
        <Animated.View
          key={`contact-${attachment.id ?? index}`}
          style={tailwind.style('flex flex-row', rowAlignment)}>
          <ContactBubble attachment={attachment} item={item} showMeta={contactOnly} />
        </Animated.View>
      ))}

      {locations.map((attachment, index) => (
        <Animated.View
          key={`location-${attachment.id ?? index}`}
          style={tailwind.style('flex flex-row items-center my-2', rowAlignment)}>
          <LocationBubble
            latitude={attachment.coordinatesLat}
            longitude={attachment.coordinatesLong}
            variant={variant}
          />
        </Animated.View>
      ))}
    </Animated.View>
  );
};
