# infra/ — Terraform (single-EC2 deploy)

Terraform for the self-owned AWS stack: one EC2 box running the whole stack via
docker-compose (api, worker, postgres, redis, caddy), plus ECR, S3 (media), SES,
Secrets Manager, and Route53. Cloned from the `sloopquest` `deploy_target = "ec2"`
path. An ECS escape hatch stays defined behind `deploy_target = "ecs"`.

See `docs/migration/01-infra-single-ec2.md`. Dev commands: `just tf-init`,
`just tf-plan`, `just tf-apply`, `just prod-ssh`.

> First `terraform apply` is manual + deliberate (needs AWS credentials);
> thereafter CI owns it.
