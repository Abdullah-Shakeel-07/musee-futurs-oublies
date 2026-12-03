/** Background + fog of a scene (mounted/unmounted with the scene). */
export function Backdrop({
  bg = '#04050d',
  fog = '#070a1c',
  near = 10,
  far = 70,
}: {
  bg?: string
  fog?: string
  near?: number
  far?: number
}) {
  return (
    <>
      <color attach="background" args={[bg]} />
      <fog attach="fog" args={[fog, near, far]} />
    </>
  )
}
