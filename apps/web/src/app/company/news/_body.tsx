import Newsroom from './_newsroom/Newsroom';

/** The newsroom with every post; its filtered views are pages of their own (view/[filter]). */
export default function NewsBody() {
  return <Newsroom filter="all" />;
}
