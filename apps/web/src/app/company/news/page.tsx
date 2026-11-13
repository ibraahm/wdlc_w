import Newsroom, { newsroomMetadata } from './_newsroom/Newsroom';

export const generateMetadata = () => newsroomMetadata('all');

export default function Page() {
  return <Newsroom filter="all" />;
}
