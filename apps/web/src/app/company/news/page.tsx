import Newsroom, { newsroomMetadata } from './_newsroom/Newsroom';

export const metadata = newsroomMetadata;

export default function Page() {
  return <Newsroom filter="all" />;
}
