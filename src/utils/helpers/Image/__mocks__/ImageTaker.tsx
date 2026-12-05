import {pickPictureProps} from '../ImageTaker';

const TakePicture = (props: pickPictureProps) => {
  props.onImageTaken?.({uri: 'test'});
};

export default TakePicture;
